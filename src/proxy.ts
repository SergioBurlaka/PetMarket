// Next 16 proxy (колишній middleware). Лише ліміт спроб входу й відновлення пароля персоналу
// за IP — логіка в src/lib/staffAuthRateLimit.ts.
// Матчер свідомо вузький: proxy буферизує тіло запиту (до 10 МБ), тож на /api/* він обрізав би
// завантаження фото в адмінці.

import { NextResponse, type NextRequest } from "next/server";

import { clientIpFrom, trustedProxyHops } from "@/lib/clientIp";
import { createStaffAuthRateLimit, tooManyAttemptsMessage } from "@/lib/staffAuthRateLimit";

// Лічильники живуть у пам'яті процесу proxy — на одному контейнері застосунку цього досить
// (README, «Технічний борг»)
const checkStaffAuth = createStaffAuthRateLimit();

export async function proxy(request: NextRequest) {
  const ip = clientIpFrom((name) => request.headers.get(name), trustedProxyHops(process.env.TRUSTED_PROXY_HOPS));
  const blocked = await checkStaffAuth(request.method, request.nextUrl.pathname, ip, Date.now());
  if (!blocked) return NextResponse.next();

  // Формат помилки Payload: адмінка показує errors[0].message у тості
  return NextResponse.json(
    { errors: [{ message: tooManyAttemptsMessage(blocked.retryAfterSec) }] },
    { status: 429, headers: { "Retry-After": String(blocked.retryAfterSec), "Cache-Control": "no-store" } },
  );
}

export const config = {
  matcher: ["/api/users/login", "/api/users/forgot-password"],
};
