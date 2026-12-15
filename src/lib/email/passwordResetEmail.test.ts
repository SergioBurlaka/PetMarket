import type { PayloadRequest } from "payload";
import { describe, expect, it } from "vitest";

import { Users } from "@/collections/Users";
import { SITE_URL } from "@/lib/siteUrl";

import { PASSWORD_RESET_SUBJECT, passwordResetEmailHtml, passwordResetUrl } from "./passwordResetEmail";

const hrefs = (html: string) => [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);

describe("passwordResetUrl", () => {
  it("SITE_URL + /admin/reset/<токен>, токен закодовано", () => {
    expect(passwordResetUrl("abc123", "https://shop.example")).toBe("https://shop.example/admin/reset/abc123");
    expect(passwordResetUrl("a/b?c", "https://shop.example/")).toBe("https://shop.example/admin/reset/a%2Fb%3Fc");
  });
});

describe("passwordResetEmailHtml", () => {
  it("кнопка й посилання текстом ведуть на одну адресу від SITE_URL", () => {
    const html = passwordResetEmailHtml({ token: "tok", siteUrl: "https://shop.example" });
    expect(hrefs(html)).toEqual(["https://shop.example/admin/reset/tok", "https://shop.example/admin/reset/tok"]);
    expect(html).toContain("MY PETS SHOP");
    expect(html).toContain("Якщо ви не запитували відновлення пароля — проігноруйте цей лист");
  });

  it("ім'я користувача екранується", () => {
    const html = passwordResetEmailHtml({ token: "t", name: '<img src=x onerror="alert(1)">', siteUrl: "https://s" });
    expect(html).not.toContain("<img");
    expect(html).toContain("Вітаємо, &lt;img");
  });
});

describe("Users.auth.forgotPassword", () => {
  const forgot = typeof Users.auth === "object" ? Users.auth.forgotPassword : undefined;

  it("тема українською", async () => {
    expect(await forgot?.generateEmailSubject?.()).toBe(PASSWORD_RESET_SUBJECT);
    expect(PASSWORD_RESET_SUBJECT).toBe("Відновлення пароля — My Pets Shop");
  });

  it("посилання в листі завжди починається з SITE_URL, хоч би який Host прийшов у запиті", async () => {
    const headers = new Headers({ host: "evil.example", "x-forwarded-host": "evil.example", origin: "https://evil.example" });
    const req = { headers, host: "evil.example", origin: "https://evil.example" } as unknown as PayloadRequest;
    const html = await forgot?.generateEmailHTML?.({ req, token: "secret-token", user: { name: "Олена" } });

    const links = hrefs(String(html));
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(link.startsWith(`${SITE_URL}/admin/reset/`)).toBe(true);
    expect(html).not.toContain("evil.example");
  });
});
