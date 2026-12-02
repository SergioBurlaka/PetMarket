"use client";

// Смужка персоналу над шапкою сайту. Хто залогінений, браузер питає сам (/api/users/me) після
// гідратації: сервер cookies не читає, тож сторінки рендеряться й кешуються однаково для всіх.
// Поки відповіді немає, для покупця чи при помилці — нічого не рендеримо (і не резервуємо висоту,
// тож у покупців макет не зсувається).

import { useEffect, useState } from "react";

import { Icon, type IconName } from "@/components/Icon";
import { NEW_ORDERS_ADMIN_URL, NEW_ORDERS_COUNT_URL, staffFrom, totalDocsOf, type Staff } from "@/lib/staff";

import { useStaffEditTarget } from "./StaffContext";

const getJson = (url: string, signal: AbortSignal): Promise<unknown> =>
  fetch(url, { credentials: "same-origin", cache: "no-store", signal }).then((r) => (r.ok ? r.json() : null));

export function StaffBar() {
  const [staff, setStaff] = useState<Staff | null>(null);
  const [newOrders, setNewOrders] = useState<number | null>(null);
  const editTarget = useStaffEditTarget();

  useEffect(() => {
    const controller = new AbortController();
    getJson("/api/users/me", controller.signal)
      .then((me) => {
        const current = staffFrom(me);
        setStaff(current);
        // Лічильник — лише для персоналу: у покупця /api/orders однаково закритий (403)
        return current ? getJson(NEW_ORDERS_COUNT_URL, controller.signal) : null;
      })
      .then((count) => setNewOrders(totalDocsOf(count)))
      .catch(() => {
        // Мережа чи скасування — смужку просто не показуємо
      });
    return () => controller.abort();
  }, []);

  if (!staff) return null;

  const logout = async () => {
    try {
      await fetch("/api/users/logout", { method: "POST", credentials: "same-origin" });
    } finally {
      // Перезавантаження, а не лише приховування: усе на сторінці має забути про сесію
      window.location.reload();
    }
  };

  return (
    <nav aria-label="Панель персоналу" className="bg-navy text-sm text-navy-text print:hidden">
      <div className="mx-auto flex h-10 max-w-[1360px] items-center gap-5 overflow-x-auto whitespace-nowrap px-4 sm:px-6">
        <span className="flex items-center gap-1.5">
          <Icon name="user" size={16} />
          <span className="max-sm:sr-only">Ви увійшли як {staff.name} ·</span>
          <span>{staff.roleLabel}</span>
        </span>
        <span className="ml-auto flex items-center gap-5">
          {editTarget && (
            <BarLink href={editTarget.href} icon="edit" title={`Редагувати ${editTarget.label} в адмінці`}>
              Редагувати<span className="max-sm:hidden"> цю сторінку</span>
            </BarLink>
          )}
          <BarLink href={newOrders ? NEW_ORDERS_ADMIN_URL : "/admin/collections/orders"} icon="box">
            {newOrders ? (
              <>
                <span className="max-sm:hidden">Нові замовлення: </span>
                <span className="sm:hidden">Нові: </span>
                {newOrders}
              </>
            ) : (
              "Замовлення"
            )}
          </BarLink>
          <BarLink href="/admin" icon="settings">
            Адмінка
          </BarLink>
          <button type="button" onClick={logout} className="flex items-center gap-1.5 text-white hover:underline">
            <Icon name="logout" size={16} />
            Вийти
          </button>
        </span>
      </div>
    </nav>
  );
}

function BarLink({ href, icon, title, children }: { href: string; icon: IconName; title?: string; children: React.ReactNode }) {
  // Звичайне <a>: адмінка — окремий root layout Payload, клієнтська навігація Next туди не годиться
  return (
    <a href={href} title={title} className="flex items-center gap-1.5 text-white hover:underline">
      <Icon name={icon} size={16} />
      {children}
    </a>
  );
}
