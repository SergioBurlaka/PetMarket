// Номер замовлення: рік + порядковий номер у межах року, 6 цифр — «2026-000001».
// Нулі попереду роблять рядкове сортування рівним числовому (потрібно для пошуку останнього).

const SEQUENCE_DIGITS = 6;

const kyivYear = new Intl.DateTimeFormat("en", { timeZone: "Europe/Kyiv", year: "numeric" });

/** Рік за київським часом: сервер може жити в UTC, а 1 січня о 01:00 у Києві — вже новий рік */
export const yearInKyiv = (date: Date = new Date()): number => Number(kyivYear.format(date));

export const formatOrderNumber = (year: number, sequence: number): string =>
  `${year}-${String(sequence).padStart(SEQUENCE_DIGITS, "0")}`;

/** Наступний номер року за останнім виданим (або перший, якщо в цьому році ще не було) */
export function nextOrderNumber(year: number, lastNumber: string | null | undefined): string {
  const match = lastNumber?.match(/^(\d{4})-(\d+)$/);
  const lastSequence = match && Number(match[1]) === year ? Number(match[2]) : 0;
  return formatOrderNumber(year, lastSequence + 1);
}
