"use client";

// Що редагувати на поточній сторінці — для пункту «Редагувати цю сторінку» смужки персоналу.
// Сторінка (серверна) рендерить <StaffEditTarget>, той кладе ціль у контекст; сам нічого не показує.
// Сервер про персонал не знає: ціль передається всім, а смужку бачить лише залогінений персонал.

import { createContext, useContext, useEffect, useState } from "react";

export type StaffEditTargetValue = { href: string; label: string };

type StaffContextValue = {
  target: StaffEditTargetValue | null;
  setTarget: (target: StaffEditTargetValue | null) => void;
};

const StaffContext = createContext<StaffContextValue>({ target: null, setTarget: () => {} });

export function StaffProvider({ children }: { children: React.ReactNode }) {
  const [target, setTarget] = useState<StaffEditTargetValue | null>(null);
  return <StaffContext.Provider value={{ target, setTarget }}>{children}</StaffContext.Provider>;
}

export const useStaffEditTarget = () => useContext(StaffContext).target;

/** Маркер сторінки: «Редагувати цю сторінку» веде на href (label — що саме: «товар», «категорію»…) */
export function StaffEditTarget({ href, label }: StaffEditTargetValue) {
  const { setTarget } = useContext(StaffContext);
  useEffect(() => {
    setTarget({ href, label });
    // Перехід на сторінку без маркера (кошик, оформлення) — пункт зникає
    return () => setTarget(null);
  }, [href, label, setTarget]);
  return null;
}
