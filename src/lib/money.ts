// Гроші в магазині зберігаються лише цілими копійками (integer),
// щоб уникнути похибок float: 0.1 + 0.2 !== 0.3.

/** Гривні → копійки: 129.5 → 12950. Округлює до копійки (0.295 → 30). */
export function uahToKopiyky(uah: number): number {
  if (!Number.isFinite(uah)) {
    throw new RangeError(`Некоректна сума в гривнях: ${uah}`);
  }
  // Math.round(-0.5) === -0, тож нормалізуємо -0 до 0
  return Math.round(uah * 100) || 0;
}

/** Копійки → гривні: 12950 → 129.5. Приймає лише цілі копійки. */
export function kopiykyToUah(kopiyky: number): number {
  if (!Number.isInteger(kopiyky)) {
    throw new RangeError(`Копійки мають бути цілим числом: ${kopiyky}`);
  }
  return kopiyky / 100;
}
