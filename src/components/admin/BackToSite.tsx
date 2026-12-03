// Посилання з адмінки Payload на сайт: під формою входу (admin.components.afterLogin)
// і внизу бічного меню над кнопкою виходу (afterNavLinks, variant "nav").
// Звичайне <a>, не next/link: адмінка й сайт — різні root layout, потрібен повний перехід.
// Стилі — BackToSite.css, без hex: «nav» — змінні теми Payload (світла й темна тема адмінки),
// «login» — бренд-змінні --mps-* (сторінка входу однакова в обох темах).

import "./BackToSite.css";

type Props = {
  /** "login" — під формою входу; "nav" — пункт бічного меню */
  variant?: "login" | "nav";
};

export default function BackToSite({ variant = "login" }: Props) {
  return (
    // Свідомо <a>: next/link з адмінки міг би спробувати клієнтський перехід в інший root layout
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a href="/" className={`mps-back-to-site mps-back-to-site--${variant}`}>
      {variant === "nav" ? "На сайт" : "← Повернутися на сайт"}
    </a>
  );
}
