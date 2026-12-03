// Текст помилки для логів сервера — без персональних даних покупця.

/**
 * Помилка запиту до БД (drizzle) має вигляд «Failed query: <sql>\nparams: <значення>» — у значеннях
 * ім'я й телефон покупця. Лишаємо лише частину до params; не Error — без подробиць.
 */
export function logSafeMessage(error: unknown): string {
  if (!(error instanceof Error)) return "невідома помилка";
  return error.message.split(/\n\s*params:/)[0].slice(0, 500);
}
