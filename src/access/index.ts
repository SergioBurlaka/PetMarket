import type { Access, FieldAccess } from "payload";

import type { User } from "@/payload-types";

// Ролі персоналу магазину: admin — власник, manager — продавець у магазині
export type Role = User["role"];

const hasRole = (user: unknown, role: Role): boolean =>
  Boolean(user) && (user as User).role === role;

/** Лише адміністратор */
export const isAdmin: Access = ({ req: { user } }) => hasRole(user, "admin");

export const isAdminField: FieldAccess = ({ req: { user } }) => hasRole(user, "admin");

/** Будь-хто з персоналу (admin або manager) — у адмінку входить лише персонал */
export const isStaff: Access = ({ req: { user } }) => Boolean(user);

/** Публічне читання: довідники каталогу бачить кожен відвідувач сайту */
export const anyone: Access = () => true;

/**
 * Для `custom` колекції чи global з публічним читанням. payload-totp обгортає доступ усіх колекцій
 * і без коду 2FA (а аноніму — завжди) повертає false; сайт читає дані як анонім, тож для read
 * обгортку вимикаємо. Запис і далі вимагає коду 2FA.
 */
export const PUBLIC_READ_WITHOUT_TOTP = { totp: { disableAccessWrapper: { read: true } } };

/** Адміністратор — усі записи; менеджер — лише власний (за id) */
export const isAdminOrSelf: Access = ({ req: { user } }) => {
  if (!user) return false;
  if (hasRole(user, "admin")) return true;
  return { id: { equals: user.id } };
};
