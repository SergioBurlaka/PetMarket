"use client";

// Сторінка оформлення: контакти → як отримати → коментар, праворуч — підсумок і «Підтвердити».
// Браузер перевіряє форму тією самою схемою, що й сервер, але рішення приймає сервер (placeOrder):
// ціни з бази, захист від спаму, ідемпотентність. Ціни змінились — замовлення не створюється,
// кошик оновлюється і покупець підтверджує ще раз.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { placeOrder } from "@/app/(frontend)/checkout/actions";
import { checkoutTexts, deliveryOptions } from "@/config/checkout";
import { type CartItem, cartSubtotalKopiyky, orderLines } from "@/lib/cart/cart";
import { clearCart, useCart, useIsClient } from "@/lib/cart/store";
import { formatPrice } from "@/lib/format";
import { createLocalStore } from "@/lib/localStore";
import {
  CONTACTS_STORAGE_KEY,
  EMPTY_CONTACTS,
  parseContacts,
  type SavedContacts,
  saveLastOrder,
} from "@/lib/orders/clientStorage";
import type { LineChange } from "@/lib/orders/pricing";
import {
  CHECKOUT_FIELDS,
  type CheckoutField,
  checkoutFieldErrors,
  type CheckoutFormValues,
  COMMENT_MAX,
  type FieldErrors,
  NAME_MAX,
} from "@/lib/orders/schema";
import { PHONE_PREFIX } from "@/lib/phone";

import { useCartQuote } from "../cart/useCartQuote";
import { Icon } from "../Icon";
import { fieldId, GroupError, groupDescribedBy, TextAreaField, TextField } from "./fields";
import { NovaPoshtaFields, type NovaPoshtaSelection } from "./NovaPoshtaFields";
import { OrderSummaryPanel } from "./OrderSummaryPanel";
import { usePhoneInput } from "./usePhoneInput";

export type CheckoutStore = { id: string; address: string; note: string | null; hours: string | null };

type CheckoutViewProps = {
  stores: CheckoutStore[];
  /** Підписаний сервером час рендера — сервер відхилить надто швидку відправку */
  formToken: string;
};

const FORM_ID = "checkout-form";

const contactsStore = createLocalStore<SavedContacts>({
  key: CONTACTS_STORAGE_KEY,
  empty: EMPTY_CONTACTS,
  parse: parseContacts,
  serialize: (v) => JSON.stringify(v),
});

export function CheckoutView(props: CheckoutViewProps) {
  const isClient = useIsClient();
  const cart = useCart();
  const router = useRouter();
  // Після успіху кошик очищається — це не привід відправляти на /cart
  const [placed, setPlaced] = useState(false);

  const empty = isClient && cart.items.length === 0;
  useEffect(() => {
    if (empty && !placed) router.replace("/cart");
  }, [empty, placed, router]);

  const waiting = placed ? "Замовлення оформлено — відкриваємо підтвердження…" : empty ? "Кошик порожній — повертаємо до кошика…" : "Завантажуємо замовлення…";

  const ready = isClient && !empty;

  return (
    <>
      {/* Телефон (< 768px): коротший заголовок і сума поруч — повний підсумок і «Підтвердити» лишаються внизу.
          «замовлення» — sr-only, а не hidden: назва сторінки для читачів екрана та сама */}
      <div className="flex items-baseline justify-between gap-3 pb-3.5 pt-4 md:pb-6 md:pt-1">
        <h1 className="text-[26px] font-bold leading-tight md:text-[40px]">
          Оформлення<span className="max-md:sr-only"> замовлення</span>
        </h1>
        {ready && (
          <span className="shrink-0 text-[15px] font-semibold text-navy md:hidden">
            <span className="sr-only">Сума: </span>
            {formatPrice(cartSubtotalKopiyky(cart))}
          </span>
        )}
      </div>
      {!isClient || empty ? (
        <p role="status" className="min-h-60 text-muted">
          {waiting}
        </p>
      ) : (
        <CheckoutForm {...props} items={cart.items} onPlaced={() => setPlaced(true)} />
      )}
    </>
  );
}

type CheckoutFormProps = CheckoutViewProps & { items: CartItem[]; onPlaced: () => void };

type Alert = { kind: "error"; text: string } | { kind: "changed"; lines: string[] };

/** Перелік змін для покупця: «Корм … — 689 ₴ → 719 ₴» */
function describeChanges(changes: LineChange[], titles: Map<string, string>): string[] {
  return changes.map((c) => {
    const title = titles.get(c.sku) ?? c.sku;
    if (c.change === "price") return `${title} — ${formatPrice(c.oldPriceKopiyky)} → ${formatPrice(c.newPriceKopiyky)}`;
    if (c.change === "amount") return `${title} — кількість виправлено за правилами товару`;
    return `${title} — немає в продажу`;
  });
}

function CheckoutForm({ stores, formToken, items, onPlaced }: CheckoutFormProps) {
  const router = useRouter();
  const quote = useCartQuote({ items }, true);

  // Форма монтується лише в браузері — збережені ім'я, телефон і вибір НП можна прочитати одразу
  const [saved] = useState(() => contactsStore.getSnapshot());
  const [values, setValues] = useState<CheckoutFormValues>(() => ({
    name: saved.name,
    phone: saved.phone || PHONE_PREFIX,
    deliveryMethod: "nova_poshta",
    storeId: "",
    npCity: saved.np?.city.name ?? "",
    npCityRef: saved.np?.city.ref ?? "",
    npWarehouse: saved.np?.warehouse?.description ?? "",
    npWarehouseRef: saved.np?.warehouse?.ref ?? "",
    npWarehouseKind: saved.np?.warehouse?.kind ?? "",
    comment: "",
  }));
  // Вибір НП для збереження після оформлення; null — ручні поля чи нічого не вибрано
  const npSelection = useRef<NovaPoshtaSelection | null>(saved.np);
  const [extraNote, setExtraNote] = useState("");
  const [triedSubmit, setTriedSubmit] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [pending, setPending] = useState(false);
  const [alert, setAlert] = useState<Alert | null>(null);
  const submitting = useRef(false);
  // Один ключ на спробу оформлення: повтор після збою мережі не створить дубль
  const idempotencyKey = useRef<string | null>(null);

  // Після першої спроби помилки оновлюються під час введення; серверна помилка поля — доки поле не змінили
  const errors: FieldErrors = { ...(triedSubmit ? checkoutFieldErrors(values) : {}), ...serverErrors };

  const update = (patch: Partial<CheckoutFormValues>) => {
    setValues((v) => ({ ...v, ...patch }));
    setServerErrors((e) => {
      const next = { ...e };
      for (const key of Object.keys(patch) as CheckoutField[]) delete next[key];
      return next;
    });
  };

  const onPhoneChange = usePhoneInput((phone) => update({ phone }));

  const focusFirstError = (errs: FieldErrors) => {
    const first = CHECKOUT_FIELDS.find((f) => errs[f]);
    if (!first) return;
    const target =
      first === "storeId" || first === "deliveryMethod"
        ? document.querySelector<HTMLInputElement>(`input[name="${first}"]`)
        : document.getElementById(fieldId(first));
    target?.focus();
  };

  const unavailable = items.filter((i) => quote.unavailable.has(i.sku));
  const total = cartSubtotalKopiyky({ items });

  const submit = async () => {
    if (submitting.current) return;
    setTriedSubmit(true);
    setAlert(null);

    const clientErrors = checkoutFieldErrors(values);
    if (Object.keys(clientErrors).length > 0) {
      focusFirstError(clientErrors);
      return;
    }
    // Плашка про товари, яких немає в продажу, уже видна в панелі — другу не додаємо
    if (unavailable.length > 0) return;

    submitting.current = true;
    setPending(true);
    idempotencyKey.current ??= crypto.randomUUID();
    const titles = new Map(items.map((i) => [i.sku, i.title]));

    try {
      const result = await placeOrder({
        form: values,
        lines: orderLines({ items }),
        seenTotalKopiyky: total,
        idempotencyKey: idempotencyKey.current,
        formToken,
        extraNote,
      });

      if (result.status === "ok") {
        onPlaced();
        const np = npSelection.current;
        contactsStore.update((prev) => ({
          name: values.name.trim(),
          phone: values.phone,
          // Наступного разу — те саме місто й пункт; ручні поля й самовивіз попередній вибір не стирають
          np: values.deliveryMethod === "nova_poshta" && np?.city && np.warehouse ? { city: np.city, kind: np.kind, warehouse: np.warehouse } : prev.np,
        }));
        saveLastOrder(result.order);
        clearCart();
        router.replace("/checkout/thanks");
        return; // кнопка лишається заблокованою до переходу
      }
      if (result.status === "invalid") {
        setServerErrors(result.fieldErrors);
        focusFirstError(result.fieldErrors);
      } else if (result.status === "cart_changed") {
        quote.applyChanges(result.changes);
        setAlert({ kind: "changed", lines: describeChanges(result.changes, titles) });
      } else {
        const text =
          result.reason === "rate_limited"
            ? checkoutTexts.rateLimited
            : result.reason === "expired"
              ? checkoutTexts.expired
              : checkoutTexts.networkError;
        setAlert({ kind: "error", text });
      }
    } catch {
      // Мережа впала: ключ лишається тим самим — якщо замовлення таки створилось, повтор поверне його
      setAlert({ kind: "error", text: checkoutTexts.networkError });
    }
    submitting.current = false;
    setPending(false);
  };

  // Ціни, які сторінка оновила сама (до натискання «Підтвердити»), — щоб «Разом» не мінявся мовчки
  const refreshed = items.flatMap((i) => {
    const before = quote.priceChanged.get(i.sku);
    return before === undefined || before === i.priceKopiyky
      ? []
      : [`${i.title} — ${formatPrice(before)} → ${formatPrice(i.priceKopiyky)}`];
  });

  const alerts = (
    <>
      {refreshed.length > 0 && alert?.kind !== "changed" && (
        <div role="status" className="flex flex-col gap-1.5 rounded-[18px] bg-lavender px-4.5 py-3.5 text-sm leading-snug text-navy">
          <strong>{checkoutTexts.pricesRefreshed}</strong>
          <ul className="flex list-disc flex-col gap-1 pl-5">
            {refreshed.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      )}
      {unavailable.length > 0 && (
        <div role="alert" className="rounded-[18px] border border-error-line bg-error-soft px-4.5 py-4 text-[15px] leading-snug text-error-ink">
          {checkoutTexts.unavailable}{" "}
          <Link href="/cart" className="font-bold underline">
            Перейти в кошик
          </Link>
        </div>
      )}
      {alert?.kind === "changed" && (
        <div role="alert" className="flex flex-col gap-2 rounded-[18px] border border-lavender-line bg-lavender px-4.5 py-4 text-[15px] leading-snug text-navy">
          <strong>{alert.lines.length > 0 ? "Кошик змінився:" : "Сума оновилася."}</strong>
          {alert.lines.length > 0 && (
            <ul className="flex list-disc flex-col gap-1 pl-5">
              {alert.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
          <span>{checkoutTexts.cartChanged}</span>
        </div>
      )}
      {alert?.kind === "error" && (
        <div role="alert" className="rounded-[18px] border border-error-line bg-error-soft px-4.5 py-4 text-[15px] leading-snug text-error-ink">
          {alert.text}
        </div>
      )}
    </>
  );

  const submitButton = (
    <>
      <button
        type="submit"
        form={FORM_ID}
        disabled={pending}
        aria-disabled={unavailable.length > 0 || undefined}
        className="flex h-14 items-center justify-center gap-2.5 rounded-full bg-navy text-[17px] font-bold text-white transition hover:bg-navy/90 disabled:cursor-wait disabled:bg-navy/60 aria-disabled:bg-navy/40"
      >
        {pending && <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
        {pending ? checkoutTexts.submitting : checkoutTexts.submit}
      </button>
      <p className="text-[13px] leading-snug text-subtle">{checkoutTexts.confirmNote}</p>
      {/* Згода без галочки: оформлення = прийняття оферти. Нова вкладка — щоб не втратити заповнену форму */}
      <p className="text-center text-[13px] leading-snug text-subtle">
        {checkoutTexts.consentBefore}{" "}
        <a href="/terms" target="_blank" rel="noopener" className="text-navy underline underline-offset-2 hover:text-coral-ink">
          {checkoutTexts.consentTermsLink}
          <span className="sr-only">{checkoutTexts.newTabHint}</span>
        </a>{" "}
        {checkoutTexts.consentAnd}{" "}
        <a href="/privacy" target="_blank" rel="noopener" className="text-navy underline underline-offset-2 hover:text-coral-ink">
          {checkoutTexts.consentPrivacyLink}
          <span className="sr-only">{checkoutTexts.newTabHint}</span>
        </a>
      </p>
    </>
  );

  const pickupAvailable = stores.length > 0;

  return (
    <div className="flex flex-wrap items-start gap-10">
      <form
        id={FORM_ID}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="flex min-w-0 flex-[2_1_640px] flex-col gap-5"
      >
        <Step number={1} title="Контакти">
          <div className="flex flex-wrap gap-4">
            <TextField
              name="name"
              label="Ім'я та прізвище"
              className="flex-[1_1_260px]"
              value={values.name}
              error={errors.name}
              autoComplete="name"
              maxLength={NAME_MAX + 20}
              onChange={(e) => update({ name: e.target.value })}
            />
            <TextField
              name="phone"
              label="Телефон"
              className="flex-[1_1_260px]"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+380 __ ___ __ __"
              value={values.phone}
              error={errors.phone}
              hint={checkoutTexts.phoneHint}
              onChange={onPhoneChange}
            />
          </div>
        </Step>

        <Step number={2} title="Як отримати">
          <fieldset aria-describedby={groupDescribedBy("deliveryMethod", errors.deliveryMethod)} className="flex flex-col gap-2">
            <legend className="sr-only">Спосіб отримання</legend>
            <div className="flex flex-wrap gap-3">
              {(["nova_poshta", "pickup"] as const)
                .filter((m) => m === "nova_poshta" || pickupAvailable)
                .map((method) => {
                  const option = deliveryOptions[method];
                  const selected = values.deliveryMethod === method;
                  return (
                    <label
                      key={method}
                      className={`flex flex-[1_1_260px] cursor-pointer items-start gap-3.5 rounded-[20px] p-[18px] transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy ${
                        selected ? "border-2 border-navy bg-mist" : "border border-line-strong bg-white hover:border-navy"
                      }`}
                    >
                      <input
                        type="radio"
                        name="deliveryMethod"
                        value={method}
                        checked={selected}
                        onChange={() => update({ deliveryMethod: method })}
                        className="mt-1 size-5 shrink-0 accent-navy"
                      />
                      <span className={`flex size-11 shrink-0 items-center justify-center rounded-[14px] text-navy ${method === "pickup" ? "bg-pink" : "bg-lavender"}`}>
                        <Icon name={option.icon} size={22} />
                      </span>
                      <span className="flex flex-col gap-1">
                        <strong className="text-base">{option.title}</strong>
                        <span className="text-sm leading-snug text-muted">{option.text}</span>
                      </span>
                    </label>
                  );
                })}
            </div>
            <GroupError name="deliveryMethod" error={errors.deliveryMethod} />
          </fieldset>

          {/* Блок НП лишається змонтованим і при самовивозі (лише ховається): його стан — те, що бачить покупець,
              і він має збігатися з полями форми після перемикання туди й назад */}
          <div hidden={values.deliveryMethod !== "nova_poshta"}>
            <NovaPoshtaFields
              values={values}
              initial={saved.np}
              errors={{ npCity: errors.npCity, npWarehouse: errors.npWarehouse }}
              onChange={update}
              onSelectionChange={(selection) => {
                npSelection.current = selection;
              }}
            />
          </div>
          {values.deliveryMethod === "pickup" && (
            <fieldset aria-describedby={groupDescribedBy("storeId", errors.storeId)} className="flex flex-col gap-2.5">
              <legend className="mb-2.5 text-sm font-semibold">Магазин</legend>
              <div className="flex flex-wrap gap-2.5">
                {stores.map((store) => {
                  const selected = values.storeId === store.id;
                  return (
                    <label
                      key={store.id}
                      className={`flex flex-[1_1_180px] cursor-pointer flex-col gap-0.5 rounded-2xl px-3.5 py-3 text-sm text-ink-soft transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy ${
                        selected
                          ? "border-2 border-navy bg-mist"
                          : errors.storeId
                            ? "border-2 border-coral-ink bg-error-soft"
                            : "border border-line bg-white hover:border-navy"
                      }`}
                    >
                      <input
                        type="radio"
                        name="storeId"
                        value={store.id}
                        checked={selected}
                        onChange={() => update({ storeId: store.id })}
                        className="sr-only"
                      />
                      <strong className="text-ink">{store.address}</strong>
                      {store.note && <span>{store.note}</span>}
                      {store.hours && <span className="text-[13px] text-subtle">{store.hours}</span>}
                    </label>
                  );
                })}
              </div>
              <GroupError name="storeId" error={errors.storeId} />
            </fieldset>
          )}
        </Step>

        <Step number={3} title="Коментар">
          <TextAreaField
            name="comment"
            label="Побажання до замовлення (необов'язково)"
            rows={3}
            value={values.comment}
            error={errors.comment}
            hint={`${values.comment.length} / ${COMMENT_MAX}`}
            placeholder="Наприклад: зателефонуйте після 18:00"
            onChange={(e) => update({ comment: e.target.value })}
          />
        </Step>

        {/* Пастка для ботів: людина поле не бачить і не потрапляє в нього з клавіатури.
            Нейтральна назва — щоб браузер не заповнив його автозаповненням */}
        <div aria-hidden="true" className="absolute -left-[10000px] top-auto size-px overflow-hidden">
          <label>
            Додаткова примітка
            <input type="text" name="extra_note" tabIndex={-1} autoComplete="off" value={extraNote} onChange={(e) => setExtraNote(e.target.value)} />
          </label>
        </div>
      </form>

      <OrderSummaryPanel
        items={items}
        placeholderIcons={quote.placeholderIcons}
        deliveryMethod={values.deliveryMethod}
        totalKopiyky={total}
        alerts={alerts}
        submit={submitButton}
      />
    </div>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`checkout-step-${number}`} className="flex flex-col gap-5 rounded-[28px] border border-line p-5 sm:p-7">
      <h2 id={`checkout-step-${number}`} className="flex items-center gap-3 text-[22px] font-bold">
        <span aria-hidden="true" className="flex size-[34px] items-center justify-center rounded-full bg-navy text-base text-white">
          {number}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}
