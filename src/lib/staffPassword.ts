// Пароль персоналу: мінімальна довжина. Payload сам вимагає лише 3 символи, а адмінка
// керує замовленнями з телефонами й адресами покупців. Наявні паролі не перевіряються —
// лише новий пароль при створенні, зміні й відновленні.

export const MIN_STAFF_PASSWORD_LENGTH = 12;

/** Текст помилки для пароля, що закороткий; `null` — пароль підходить або його в запиті нема */
export function staffPasswordError(password: unknown): string | null {
  if (typeof password !== "string" || password === "") return null;
  if (password.length >= MIN_STAFF_PASSWORD_LENGTH) return null;
  return `Пароль має містити щонайменше ${MIN_STAFF_PASSWORD_LENGTH} символів.`;
}
