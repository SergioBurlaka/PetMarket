// Український номер телефону: нормалізація для збереження, маска для поля вводу, маскування для показу.

/** Будь-який запис номера («067 123 45 67», «+38 (067) 123-45-67») → «+380671234567»; не номер — null */
export function normalizePhone(input: string | null | undefined): string | null {
  const digits = input?.replace(/\D/g, "") ?? "";
  if (/^380\d{9}$/.test(digits)) return `+${digits}`;
  if (/^0\d{9}$/.test(digits)) return `+38${digits}`;
  return null;
}

/**
 * Номер для показу на сайті: будь-який запис («0961793326», «+38 (096) 179-33-26») → «+380 96 179 33 26».
 * У tel: — нормалізований без пробілів (normalizePhone). Не номер — null.
 */
export function formatPhone(input: string | null | undefined): string | null {
  const normalized = normalizePhone(input);
  if (!normalized) return null;
  const d = normalized.slice(4);
  return `+380 ${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 7)} ${d.slice(7, 9)}`;
}

export const PHONE_PREFIX = "+380 ";

/**
 * Цифри номера після коду країни (ще без обрізання до 9). У полі вже стоїть «+380 », тож
 * набране чи вставлене «380…», «+380…», «0…» опиняється після префікса — ці повтори відкидаються.
 */
function localDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  // «3», «38», «380» — залишки префікса, а не початок номера
  if ("380".startsWith(digits)) return "";
  let local = digits.startsWith("380") ? digits.slice(3) : digits;
  // Повторний код країни: коду оператора «380…» не буває
  while (local.startsWith("380")) local = local.slice(3);
  // «0» перед кодом оператора: щойно набраний нуль (одна цифра) або номер у форматі 0XXXXXXXXX.
  // Нуль у коротшому номері — це правка: стерли «5» у «+380 50 …», і нуль лишається на місці
  if (local.startsWith("0") && (local.length === 1 || local.length >= 10)) local = local.slice(1);
  return local;
}

/**
 * Маска поля: «+380 XX XXX XX XX». Приймає будь-який введений текст (і вставлений «0671234567»),
 * лишає 9 цифр після коду країни. Стерли префікс — він повертається порожнім.
 */
export function formatPhoneInput(raw: string): string {
  const d = localDigits(raw).slice(0, 9);
  const groups = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean);
  return PHONE_PREFIX + groups.join(" ");
}

/**
 * Де поставити курсор після маски: raw — значення поля після правки, caret — курсор у raw.
 * Рахуємо цифри ліворуч від курсора без тих, що маска відкинула з початку (префікс «+380 »,
 * повторні 380/0), і ставимо курсор одразу після тієї самої цифри у formatPhoneInput(raw).
 * Пробіли маски не рахуються, тож Backspace на пробілі не «залипає»; у префікс курсор не стає.
 */
export function phoneCaretAfterFormat(raw: string, caret: number): number {
  const formatted = formatPhoneInput(raw);
  // Найчастіше — друк у кінці: курсор лишається в кінці
  if (caret >= raw.length) return formatted.length;
  // Маска відкидає цифри лише з початку: номер — це хвіст усіх цифр raw
  const dropped = raw.replace(/\D/g, "").length - localDigits(raw).length;
  const before = raw.slice(0, caret).replace(/\D/g, "").length;
  const digitsBefore = Math.min(Math.max(before - dropped, 0), 9);
  let pos = PHONE_PREFIX.length;
  for (let seen = 0; seen < digitsBefore && pos < formatted.length; pos++) {
    if (/\d/.test(formatted[pos])) seen++;
  }
  return pos;
}

/** «+380671234545» → «+380 67 *** ** 45»: на сторінці подяки видно, що номер свій, але не весь */
export function maskPhone(normalized: string): string {
  const d = normalized.replace(/\D/g, "").slice(3);
  return d.length === 9 ? `+380 ${d.slice(0, 2)} *** ** ${d.slice(7)}` : "";
}
