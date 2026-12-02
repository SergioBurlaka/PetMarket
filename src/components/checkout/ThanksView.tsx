"use client";

// Сторінка подяки: дані — лише з sessionStorage цієї вкладки (відповідь сервера одразу після оформлення).
// Нова вкладка чи інший пристрій — загальний текст без номера й деталей.

import Link from "next/link";

import { useIsClient } from "@/lib/cart/store";
import { readLastOrder } from "@/lib/orders/clientStorage";
import type { OrderSummary } from "@/lib/orders/createOrder";

import { Icon } from "../Icon";

type ThanksViewProps = { phone: { label: string; href: string } | null };

function nextSteps(order: OrderSummary | null) {
  const call = order?.phoneMasked ? (
    <>
      <strong>Менеджер зателефонує</strong> на {order.phoneMasked}, щоб підтвердити наявність і суму.
    </>
  ) : (
    <>
      <strong>Менеджер зателефонує</strong>, щоб підтвердити наявність і суму.
    </>
  );

  let delivery;
  if (order?.deliveryMethod === "nova_poshta") {
    // З підказок НП — «у відділення №12, Запоріжжя»; ручне введення — як ввів покупець
    const place = [order.npPoint ?? order.npWarehouse, order.npCity].filter(Boolean).join(", ");
    delivery = (
      <>
        <strong>Нова Пошта:</strong> після передоплати відправимо{place ? ` у ${place}` : ""}.
      </>
    );
  } else if (order?.deliveryMethod === "pickup") {
    delivery = (
      <>
        <strong>Самовивіз{order.storeAddress ? ` (${order.storeAddress})` : ""}:</strong> повідомимо, коли замовлення буде готове.
      </>
    );
  } else {
    delivery = (
      <>
        <strong>Нова Пошта:</strong> після передоплати відправимо у вибране відділення. <strong>Самовивіз:</strong> повідомимо, коли
        замовлення буде готове.
      </>
    );
  }

  return [call, delivery, <>Решту суми сплачуєте при отриманні.</>];
}

export function ThanksView({ phone }: ThanksViewProps) {
  const isClient = useIsClient();
  // sessionStorage — лише в браузері; на сервері й під час гідратації — загальний текст
  const order = isClient ? readLastOrder() : null;

  return (
    <>
      <section className="mx-auto mt-8 flex max-w-[760px] flex-col items-center gap-[18px] rounded-[32px] bg-pink px-6 py-12 text-center sm:mt-14 sm:px-12 sm:py-14">
        <span className="flex size-[88px] items-center justify-center rounded-full bg-white text-success">
          <Icon name="check" size={44} strokeWidth={2.4} />
        </span>
        <h1 className="text-[30px] font-extrabold leading-tight tracking-[-0.5px] sm:text-[40px]">
          {order ? "Дякуємо! Замовлення прийнято" : "Дякуємо! Менеджер зателефонує"}
        </h1>
        {order && (
          <span className="text-lg text-ink-soft">
            Номер замовлення <strong className="text-navy">№ {order.orderNumber}</strong>
          </span>
        )}
      </section>

      <section aria-labelledby="thanks-next" className="mx-auto mt-8 flex max-w-[760px] flex-col gap-4">
        <h2 id="thanks-next" className="text-2xl font-bold">
          Що далі
        </h2>
        <ol className="flex flex-col gap-3">
          {nextSteps(order).map((step, i) => (
            <li key={i} className="flex items-start gap-3.5 rounded-[20px] bg-mist p-[18px]">
              <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy font-bold text-white">
                {i + 1}
              </span>
              <span className="pt-1 text-base leading-normal">{step}</span>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap justify-center gap-3 pt-3">
          <Link href="/catalog" className="flex h-[52px] items-center rounded-full bg-navy px-7 font-semibold text-white hover:bg-navy/90">
            Повернутися до покупок
          </Link>
          {phone && (
            <a href={phone.href} className="flex h-[52px] items-center gap-2 rounded-full bg-lavender px-6 font-semibold text-navy hover:bg-lavender-line">
              <Icon name="phone" size={18} />
              {phone.label}
            </a>
          )}
        </div>
      </section>
    </>
  );
}
