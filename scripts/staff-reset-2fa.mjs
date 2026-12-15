// Скидання 2FA працівника за email — коли адмін сам загубив телефон і не може зайти в адмінку
// (іншому працівникові адмін скидає 2FA кнопкою в його картці).
//   Локально:  npm run staff:reset-2fa -- <email>          (DATABASE_URI — з .env)
//   На сервері: docker compose -f docker-compose.prod.yml --env-file .env.production \
//                 exec app node scripts/staff-reset-2fa.mjs <email>
// У бойовому образі нема Payload CLI й вихідного коду, тож тут — прямий SQL через pg (він є в образі).
// Змінює лише поля 2FA одного користувача, однією транзакцією; email не знайдено — нічого не змінює.
//
// Назви з міграції плагіна payload-totp (src/migrations/20261215_210925_staff_totp.ts):
// users.totp_secret — секрет (NULL = 2FA не налаштована, наступний вхід — екран налаштування);
// totp_attempts — лічильник невірних кодів, id рядка = id користувача текстом.

import { fileURLToPath } from "node:url";

/** Обнуляє 2FA користувача з цим email (без регістру). Повертає email або null, якщо такого нема. */
export async function resetStaffTotp(client, email) {
  await client.query("BEGIN");
  try {
    // Параметризований запит: email не склеюється з SQL
    const { rows } = await client.query(
      "UPDATE users SET totp_secret = NULL WHERE lower(email) = lower($1) RETURNING id, email",
      [email],
    );
    if (rows.length !== 1) {
      await client.query("ROLLBACK");
      return null;
    }
    await client.query("DELETE FROM totp_attempts WHERE id = $1", [String(rows[0].id)]);
    await client.query("COMMIT");
    return rows[0].email;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

async function main() {
  const email = (process.argv[2] ?? "").trim();
  if (!email) {
    console.error("Вкажіть email: node scripts/staff-reset-2fa.mjs <email>");
    process.exit(1);
  }
  if (!process.env.DATABASE_URI) {
    console.error("Не задано DATABASE_URI.");
    process.exit(1);
  }

  const { default: pg } = await import("pg");
  const client = new pg.Client({ connectionString: process.env.DATABASE_URI });
  await client.connect();
  try {
    const reset = await resetStaffTotp(client, email);
    if (!reset) {
      console.error(`Користувача з email ${email} не знайдено — нічого не змінено.`);
      process.exitCode = 1;
      return;
    }
    // Лише email — секретів у виводі нема
    console.log(`2FA скинуто: ${reset}. Під час наступного входу — налаштування коду заново.`);
  } finally {
    await client.end();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error("Не вдалося скинути 2FA:", error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
