// Логотип магазину в адмінці Payload (admin.components.graphics.Logo): сторінка входу й verify.
// Та сама лапка, що в шапці сайту (PawLogo), але без Tailwind — адмінка його не підключає.
// Стилі — AdminBrand.css, кольори — дзеркало токенів --mps-* з custom.scss.

import { PawLogo } from "@/components/Icon";

import "./AdminBrand.css";

export default function AdminLogo() {
  return (
    // Свідомо <a>: next/link з адмінки міг би спробувати клієнтський перехід в інший root layout
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a href="/" className="mps-admin-logo" aria-label="My Pets Shop — на сайт">
      <span className="mps-admin-logo__mark">
        <PawLogo size={34} />
      </span>
      <span className="mps-admin-logo__text">
        <span className="mps-admin-logo__name">MY PETS</span>
        <span className="mps-admin-logo__shop">SHOP</span>
      </span>
    </a>
  );
}
