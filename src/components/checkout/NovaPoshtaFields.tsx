"use client";

// Доставка Новою Поштою: місто з підказками → «Відділення / Поштомат» → пункт з підказками (через проксі /np/*).
// У форму йдуть назви (для показу й на випадок збою), Ref-и й вид пункту; назви для замовлення сервер бере з НП.
// НП недоступна (503 чи мережа) — повідомлення й ручні текстові поля: оформлення працює й так.

import { useState } from "react";

import { novaPoshtaTexts, popularCities } from "@/config/checkout";
import { citiesUrl, type CitiesResponse, warehousesUrl, type WarehousesResponse } from "@/lib/novaPoshta/browser";
import type { City } from "@/lib/novaPoshta/cities";
import { NP_CITY_QUERY_MIN, NP_QUERY_MAX, npQuery } from "@/lib/novaPoshta/query";
import type { Warehouse, WarehouseKind } from "@/lib/novaPoshta/warehouses";
import type { SavedNovaPoshta } from "@/lib/orders/clientStorage";
import { type CheckoutFormValues, NP_CITY_MAX, NP_WAREHOUSE_MAX } from "@/lib/orders/schema";

import { Combobox } from "./Combobox";
import { TextField } from "./fields";
import { type NpSearch, useNpSearch } from "./useNpSearch";

/** Поля форми, які заповнює цей блок */
export type NovaPoshtaValues = Pick<CheckoutFormValues, "npCity" | "npWarehouse" | "npCityRef" | "npWarehouseRef" | "npWarehouseKind">;

/** Що вибрано (для збереження в mps-checkout-v1 після оформлення) */
export type NovaPoshtaSelection = { city: City | null; kind: WarehouseKind; warehouse: Warehouse | null };

type NovaPoshtaFieldsProps = {
  values: NovaPoshtaValues;
  /** Останній збережений вибір — підставляється при відкритті сторінки */
  initial: SavedNovaPoshta | null;
  errors: { npCity?: string; npWarehouse?: string };
  onChange: (patch: Partial<NovaPoshtaValues>) => void;
  onSelectionChange: (selection: NovaPoshtaSelection | null) => void;
};

/** Скільки пунктів у місті показати одразу при фокусі (без введення) */
const SHOW_ALL_MAX = 15;

const NO_WAREHOUSE: Partial<NovaPoshtaValues> = { npWarehouse: "", npWarehouseRef: "", npWarehouseKind: "" };

const KIND_LABEL: Record<WarehouseKind, string> = { branch: "Відділення", postomat: "Поштомат" };

/** «№12 · вул. Героїв Крут, 78» — у полі й у списку */
const warehouseText = (w: Warehouse) => `№${w.number} · ${w.shortAddress}`;

const dataOf = <T,>(search: NpSearch<T>): T | null =>
  search.status === "ok" ? search.data : search.status === "loading" ? search.last : null;

export function NovaPoshtaFields({ values, initial, errors, onChange, onSelectionChange }: NovaPoshtaFieldsProps) {
  const [manual, setManual] = useState(false);
  const [city, setCity] = useState<City | null>(initial?.city ?? null);
  const [cityText, setCityText] = useState(initial?.city.name ?? "");
  const [kind, setKind] = useState<WarehouseKind>(initial?.kind ?? "branch");
  const [warehouse, setWarehouse] = useState<Warehouse | null>(initial?.warehouse ?? null);
  const [warehouseInput, setWarehouseInput] = useState(initial?.warehouse ? warehouseText(initial.warehouse) : "");

  const select = (next: NovaPoshtaSelection) => onSelectionChange(next.city ? next : null);

  // НП недоступна: ручні поля з тим, що покупець уже вибрав чи ввів; Ref-и прибираємо (нічим підтвердити)
  const goManual = () => {
    if (manual) return;
    setManual(true);
    onSelectionChange(null);
    onChange({
      npCity: city?.name ?? cityText.trim(),
      npCityRef: "",
      npWarehouse: warehouse?.description ?? "",
      npWarehouseRef: "",
      npWarehouseKind: "",
    });
  };

  // Місто: пошук лише поки місто не вибране (вибране — текст поля збігається з назвою)
  const cityQuery = !city && npQuery(cityText).length >= NP_CITY_QUERY_MIN ? cityText.trim() : null;
  const citySearch = useNpSearch<CitiesResponse>(manual || !cityQuery ? null : citiesUrl(cityQuery), { onUnavailable: goManual });

  // Пункти: усі пункти виду (без запиту — одразу, щоб знати, скільки їх) і пошук за введеним текстом
  const warehouseScope = city ? `${city.ref}:${kind}` : "";
  const allWarehouses = useNpSearch<WarehousesResponse>(manual || !city ? null : warehousesUrl(city.ref, kind, ""), {
    delayMs: 0,
    onUnavailable: goManual,
    scope: warehouseScope,
  });
  const warehouseQuery = city && !warehouse && warehouseInput.trim() ? warehouseInput.trim() : null;
  const warehouseSearch = useNpSearch<WarehousesResponse>(
    manual || !city || !warehouseQuery ? null : warehousesUrl(city.ref, kind, warehouseQuery),
    { onUnavailable: goManual, scope: warehouseScope },
  );

  // Живий регіон є в DOM завжди — інакше скрінрідер може не озвучити повідомлення, що з'явилось разом із ним
  const fallbackStatus = (
    <p role="status" className={manual ? "rounded-[18px] bg-lavender px-4.5 py-3.5 text-sm leading-snug text-navy" : "sr-only"}>
      {manual ? novaPoshtaTexts.unavailable : ""}
    </p>
  );

  if (manual) {
    return (
      <div className="flex flex-col gap-3.5">
        {fallbackStatus}
        <TextField
          name="npCity"
          label="Місто"
          value={values.npCity}
          error={errors.npCity}
          autoComplete="address-level2"
          placeholder="Наприклад: Запоріжжя"
          maxLength={NP_CITY_MAX}
          onChange={(e) => onChange({ npCity: e.target.value })}
        />
        <TextField
          name="npWarehouse"
          label="Номер або адреса відділення / поштомату"
          value={values.npWarehouse}
          error={errors.npWarehouse}
          autoComplete="off"
          placeholder="Наприклад: Відділення №5 або поштомат №2345"
          maxLength={NP_WAREHOUSE_MAX}
          onChange={(e) => onChange({ npWarehouse: e.target.value })}
        />
      </div>
    );
  }

  // --- Місто ---
  const cityOptions = city ? [] : cityQuery ? (dataOf(citySearch)?.items ?? []) : cityText.trim() ? [] : popularCities;
  const cityMessage = city
    ? null
    : !cityQuery
      ? cityText.trim()
        ? novaPoshtaTexts.cityTooShort
        : null
      : citySearch.status === "loading" && cityOptions.length === 0
        ? novaPoshtaTexts.searching
        : citySearch.status === "error"
          ? novaPoshtaTexts.error
          : citySearch.status === "ok" && cityOptions.length === 0
            ? novaPoshtaTexts.notFound
            : null;

  const chooseCity = (next: City) => {
    setCity(next);
    setCityText(next.name);
    setWarehouse(null);
    setWarehouseInput("");
    onChange({ npCity: next.name, npCityRef: next.ref, ...NO_WAREHOUSE });
    select({ city: next, kind, warehouse: null });
  };

  const typeCity = (text: string) => {
    setCityText(text);
    if (city || warehouse) {
      setCity(null);
      setWarehouse(null);
      setWarehouseInput("");
      onChange({ npCity: "", npCityRef: "", ...NO_WAREHOUSE });
      select({ city: null, kind, warehouse: null });
    }
  };

  // --- Пункт ---
  const all = dataOf(allWarehouses);
  const found = dataOf(warehouseSearch);
  // «Усі пункти одразу» — лише коли список повний (усі типи НП відповіли) і короткий
  const showAll = Boolean(all && !all.partial && all.total <= SHOW_ALL_MAX);
  const warehouseOptions = !city || warehouse ? [] : warehouseQuery ? (found?.items ?? []) : showAll && all ? all.items : [];
  let warehouseMessage: string | null = null;
  if (city && !warehouse) {
    if (warehouseQuery) {
      if (warehouseSearch.status === "loading" && warehouseOptions.length === 0) warehouseMessage = novaPoshtaTexts.searching;
      else if (warehouseSearch.status === "error") warehouseMessage = novaPoshtaTexts.error;
      else if (warehouseSearch.status === "ok" && warehouseOptions.length === 0) warehouseMessage = novaPoshtaTexts.warehouseNotFound;
      else if (found?.partial) warehouseMessage = novaPoshtaTexts.partial;
    } else if (allWarehouses.status === "loading" && !all) {
      warehouseMessage = novaPoshtaTexts.searching;
    } else if (allWarehouses.status === "error") {
      warehouseMessage = novaPoshtaTexts.error;
    } else if (all?.partial) {
      warehouseMessage = novaPoshtaTexts.partial;
    } else if (all && all.total === 0) {
      warehouseMessage = novaPoshtaTexts.warehouseNotFound;
    } else if (all && all.total > SHOW_ALL_MAX) {
      warehouseMessage = novaPoshtaTexts.warehouseHint(all.total);
    }
  }

  const chooseWarehouse = (next: Warehouse) => {
    setWarehouse(next);
    setWarehouseInput(warehouseText(next));
    onChange({ npWarehouse: next.description, npWarehouseRef: next.ref, npWarehouseKind: next.kind });
    select({ city, kind, warehouse: next });
  };

  const typeWarehouse = (text: string) => {
    setWarehouseInput(text);
    if (warehouse) {
      setWarehouse(null);
      onChange(NO_WAREHOUSE);
      select({ city, kind, warehouse: null });
    }
  };

  const chooseKind = (next: WarehouseKind) => {
    if (next === kind) return;
    setKind(next);
    setWarehouse(null);
    setWarehouseInput("");
    onChange(NO_WAREHOUSE);
    select({ city, kind: next, warehouse: null });
  };

  // Поле заповнене, але не вибране зі списку — підказка вибрати (схема побачить порожню назву)
  const cityError = errors.npCity && cityText.trim() && !city ? novaPoshtaTexts.pickCity : errors.npCity;
  const warehouseError = errors.npWarehouse && warehouseInput.trim() && !warehouse ? novaPoshtaTexts.pickWarehouse : errors.npWarehouse;
  const weightHint = warehouse?.kind === "postomat" && warehouse.maxWeightKg ? `до ${warehouse.maxWeightKg} кг` : undefined;

  return (
    <div className="flex flex-col gap-4">
      {fallbackStatus}
      <Combobox<City>
        name="npCity"
        label="Місто"
        inputValue={cityText}
        onInputChange={typeCity}
        options={cityOptions}
        optionKey={(c) => c.ref}
        renderOption={(c) => (
          <span>
            <span className="text-xs text-subtle">{c.type}</span> <strong className="font-semibold">{c.name}</strong>{" "}
            <span className="text-subtle">
              · {c.area} обл.{c.region ? `, ${c.region} р-н` : ""}
            </span>
          </span>
        )}
        onSelect={chooseCity}
        message={cityMessage}
        caption={!cityText.trim() ? novaPoshtaTexts.popularCaption : null}
        error={cityError}
        placeholder="Почніть вводити назву"
        maxLength={NP_QUERY_MAX}
      />

      <fieldset disabled={!city} className="flex flex-col gap-2 disabled:opacity-60">
        {/* Як у макеті: видимого підпису нема, для скрінрідера — назва групи */}
        <legend className="sr-only">Тип пункту</legend>
        <div className="flex gap-2">
          {(["branch", "postomat"] as const).map((k) => (
            <label
              key={k}
              className={`flex h-10 cursor-pointer items-center rounded-full px-[18px] text-sm transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy has-[:disabled]:cursor-not-allowed ${
                kind === k ? "bg-navy font-semibold text-white" : "border border-line-strong bg-white font-medium text-navy hover:border-navy"
              }`}
            >
              <input type="radio" name="npWarehouseKind" value={k} checked={kind === k} onChange={() => chooseKind(k)} className="sr-only" />
              {KIND_LABEL[k]}
            </label>
          ))}
        </div>
      </fieldset>

      <Combobox<Warehouse>
        name="npWarehouse"
        label={KIND_LABEL[kind]}
        inputValue={warehouseInput}
        onInputChange={typeWarehouse}
        options={warehouseOptions}
        optionKey={(w) => w.ref}
        renderOption={(w) => (
          <span>
            <strong className="font-semibold">№{w.number}</strong> <span className="text-ink-soft">· {w.shortAddress}</span>
          </span>
        )}
        onSelect={chooseWarehouse}
        message={warehouseMessage}
        error={warehouseError}
        hint={weightHint}
        disabled={!city}
        placeholder={city ? "Почніть вводити номер або адресу" : "Спершу оберіть місто"}
        maxLength={NP_QUERY_MAX}
      />
    </div>
  );
}
