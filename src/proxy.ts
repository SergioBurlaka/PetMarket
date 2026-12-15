// Next 16 proxy (колишній middleware):
// - ліміт спроб входу, відновлення пароля й кодів 2FA персоналу за IP — логіка в src/lib/staffAuthRateLimit.ts;
// - заголовок x-pathname для сторінок адмінки — з нього плагін 2FA (payload-totp) знає, на якій
//   сторінці людина, і не зациклює редирект на екран коду.
// Матчер свідомо вузький: proxy буферизує тіло запиту (до 10 МБ), тож на /api/* він обрізав би
// завантаження фото в адмінці. /admin/* — сторінки й невеликі server functions; фото йдуть через /api/media.

import { NextResponse, type NextRequest } from "next/server";

import { clientIpFrom, trustedProxyHops } from "@/lib/clientIp";
import { createStaffAuthRateLimit, isTotpPath, tooManyAttemptsMessage } from "@/lib/staffAuthRateLimit";

// Лічильники живуть у пам'яті процесу proxy — на одному контейнері застосунку цього досить
// (README, «Технічний борг»)
const checkStaffAuth = createStaffAuthRateLimit();

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    // Заголовок запиту (не відповіді): його читає headers() у серверних компонентах адмінки.
    // Ставимо самі, тож підставлене клієнтом значення перезаписується
    const headers = new Headers(request.headers);
    headers.set("x-pathname", pathname);
    return NextResponse.next({ request: { headers } });
  }

  const ip = clientIpFrom((name) => request.headers.get(name), trustedProxyHops(process.env.TRUSTED_PROXY_HOPS));
  const blocked = await checkStaffAuth(request.method, pathname, ip, Date.now());
  if (!blocked) return NextResponse.next();

  const message = tooManyAttemptsMessage(blocked.retryAfterSec);
  // Адмінка Payload показує тост з errors[0].message, форми 2FA плагіна — з message
  const body = isTotpPath(pathname) ? { ok: false, message } : { errors: [{ message }] };
  return NextResponse.json(body, {
    status: 429,
    headers: { "Retry-After": String(blocked.retryAfterSec), "Cache-Control": "no-store" },
  });
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/users/login", "/api/users/forgot-password", "/api/verify-totp", "/api/setup-totp"],
};
