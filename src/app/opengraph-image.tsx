// Загальна картинка для соцмереж і месенджерів (og:image), 1200×630 — за макетом #artboard-OgImage.
// Лежить у корені app, а не в (frontend): у route group Next дописує до адреси хеш, а тут вона стала — /opengraph-image.
// Генерується на build (БД не потрібна) і далі віддається як статичний PNG.

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

export const alt = "My Pets Shop — зоомагазин у Запоріжжі";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Дзеркало токенів з src/app/(frontend)/globals.css (@theme): генератор не бачить CSS-змінних
const COLORS = {
  pink: "#f9d3e3",
  pinkSoft: "#fce7ef",
  navy: "#1f3470",
  coral: "#e8502e",
  ink: "#1b1b1f",
  white: "#ffffff",
} as const;

// Статичні TTF (не woff2 і не змінний шрифт — ImageResponse їх не читає); ліцензія — OFL.txt поруч
const fontsDir = join(process.cwd(), "src/assets/fonts");
const fonts = Promise.all(
  (
    [
      ["Onest-Medium.ttf", 500],
      ["Onest-Bold.ttf", 700],
      ["Onest-ExtraBold.ttf", 800],
    ] as const
  ).map(async ([file, weight]) => ({ name: "Onest", data: await readFile(join(fontsDir, file)), weight, style: "normal" as const })),
);

/** Лапка — той самий знак, що в логотипі */
function Paw({ size: px, color }: { size: number; color: string }) {
  return (
    <svg width={px} height={px} viewBox="0 0 24 24" fill={color}>
      <ellipse cx="6" cy="10" rx="2" ry="2.6" />
      <ellipse cx="10" cy="6" rx="2" ry="2.6" />
      <ellipse cx="14" cy="6" rx="2" ry="2.6" />
      <ellipse cx="18" cy="10" rx="2" ry="2.6" />
      <path d="M12 11c-3 0-6 3.6-6 6.2 0 1.8 1.4 2.8 3 2.8 1.2 0 2-.6 3-.6s1.8.6 3 .6c1.6 0 3-1 3-2.8C18 14.6 15 11 12 11z" />
    </svg>
  );
}

export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 64,
          padding: "0 88px",
          background: COLORS.pink,
          fontFamily: "Onest",
          overflow: "hidden",
        }}
      >
        {/* Велика бліда лапка в правому нижньому куті, обрізана краєм */}
        <div style={{ position: "absolute", right: -120, bottom: -150, display: "flex", transform: "rotate(18deg)" }}>
          <Paw size={560} color={COLORS.pinkSoft} />
        </div>

        <div
          style={{
            width: 280,
            height: 280,
            flexShrink: 0,
            borderRadius: 999,
            background: COLORS.white,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 20px 60px rgba(31, 52, 112, 0.12)",
          }}
        >
          <Paw size={168} color={COLORS.navy} />
        </div>

        <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}>
            <span style={{ fontSize: 112, fontWeight: 800, letterSpacing: -3, color: COLORS.navy }}>MY PETS</span>
            <span style={{ fontSize: 44, fontWeight: 700, letterSpacing: 14, color: COLORS.coral, marginTop: 10 }}>SHOP</span>
          </div>
          <span style={{ fontSize: 36, fontWeight: 700, lineHeight: 1.2, color: COLORS.ink }}>Зоомагазин у Запоріжжі</span>
          <span
            style={{
              alignSelf: "flex-start",
              display: "flex",
              alignItems: "center",
              height: 60,
              padding: "0 28px",
              borderRadius: 999,
              background: COLORS.navy,
              color: COLORS.white,
              fontSize: 26,
              fontWeight: 500,
            }}
          >
            Самовивіз · Нова Пошта по Україні
          </span>
        </div>
      </div>
    ),
    { ...size, fonts: await fonts },
  );
}
