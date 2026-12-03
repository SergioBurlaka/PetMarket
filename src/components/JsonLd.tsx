/** Розмітка schema.org для пошуковиків; кілька об'єктів — масивом в одному script */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      // «<» екрануємо, щоб текст із CMS (назва, адреса) не міг закрити тег script
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
