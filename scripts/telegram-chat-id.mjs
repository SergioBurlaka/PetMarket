// Друкує id чатів, де бот бачив повідомлення, — щоб вписати TELEGRAM_CHAT_ID у .env.
// Запуск: npm run telegram:chat-id (node --env-file=.env, без залежностей). Токен не друкується.

const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
if (!token) {
  console.error("Не задано TELEGRAM_BOT_TOKEN у .env (токен видає @BotFather).");
  process.exit(1);
}

let data;
try {
  const response = await fetch(`https://api.telegram.org/bot${token}/getUpdates`, { signal: AbortSignal.timeout(10_000) });
  data = await response.json();
  if (!data.ok) {
    console.error(`Telegram ${response.status}: ${data.description ?? "помилка"}`);
    process.exit(1);
  }
} catch {
  // Текст помилки fetch може містити URL з токеном — не друкуємо його
  console.error("Не вдалося звернутися до Telegram: перевірте інтернет і повторіть.");
  process.exit(1);
}

// Повідомлення в групі, додавання бота в групу, пости каналу — усюди є chat
const chats = new Map();
for (const update of data.result) {
  const chat = (update.message ?? update.edited_message ?? update.channel_post ?? update.my_chat_member)?.chat;
  if (chat) chats.set(chat.id, chat);
}

if (chats.size === 0) {
  console.log("Бот ще не бачив жодного повідомлення. Додайте його в групу, напишіть у групу будь-що й повторіть.");
  process.exit(0);
}

const kinds = { group: "група", supergroup: "група", channel: "канал", private: "особистий чат" };
for (const chat of chats.values()) {
  const name = chat.title ?? [chat.first_name, chat.last_name].filter(Boolean).join(" ");
  console.log(`${String(chat.id).padEnd(16)} ${kinds[chat.type] ?? chat.type} «${name}»`);
}
console.log("\nДля групи id від'ємний — впишіть його в .env: TELEGRAM_CHAT_ID=-100…");
