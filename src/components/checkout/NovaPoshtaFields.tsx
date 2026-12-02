"use client";

// Доставка Новою Поштою. Поки — два текстові поля; завдання 06 замінить цей компонент пошуком
// міст і відділень через API (решта форми й схема валідації лишаються, змінюються лише поля npCity / npWarehouse).

import { NP_CITY_MAX, NP_WAREHOUSE_MAX } from "@/lib/orders/schema";

import { TextField } from "./fields";

type NovaPoshtaFieldsProps = {
  city: string;
  warehouse: string;
  errors: { npCity?: string; npWarehouse?: string };
  onChange: (patch: { npCity?: string; npWarehouse?: string }) => void;
};

export function NovaPoshtaFields({ city, warehouse, errors, onChange }: NovaPoshtaFieldsProps) {
  return (
    <div className="flex flex-col gap-3.5">
      <TextField
        name="npCity"
        label="Місто"
        value={city}
        error={errors.npCity}
        autoComplete="address-level2"
        placeholder="Наприклад: Запоріжжя"
        maxLength={NP_CITY_MAX}
        onChange={(e) => onChange({ npCity: e.target.value })}
      />
      <TextField
        name="npWarehouse"
        label="Номер або адреса відділення / поштомату"
        value={warehouse}
        error={errors.npWarehouse}
        autoComplete="off"
        placeholder="Наприклад: Відділення №5 або поштомат №2345"
        maxLength={NP_WAREHOUSE_MAX}
        onChange={(e) => onChange({ npWarehouse: e.target.value })}
      />
    </div>
  );
}
