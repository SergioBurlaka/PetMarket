// Іконка адмінки (admin.components.graphics.Icon): лапка на рожевому квадраті.
// Payload 3 показує її першою «крихтою» в шапці адмінки (посилання на дашборд), не в бічному меню.

import { PawLogo } from "@/components/Icon";

import "./AdminBrand.css";

export default function AdminIcon() {
  return (
    <span className="mps-admin-icon">
      <PawLogo size={18} />
    </span>
  );
}
