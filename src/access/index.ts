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

/** Адміністратор — усі записи; менеджер — лише власний (за id) */
export const isAdminOrSelf: Access = ({ req: { user } }) => {
  if (!user) return false;
  if (hasRole(user, "admin")) return true;
  return { id: { equals: user.id } };
};
