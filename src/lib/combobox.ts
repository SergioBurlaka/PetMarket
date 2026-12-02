// Стан випадного списку combobox (патерн WAI-ARIA 1.2): відкритий чи ні й активний варіант для
// aria-activedescendant. Чиста логіка без React — тестується окремо (компонент — src/components/checkout/Combobox.tsx).

export type ComboboxState = {
  open: boolean;
  /** Індекс активного варіанта; -1 — жоден (фокус лишається в полі без підсвітки) */
  active: number;
};

export type ComboboxAction =
  | { type: "open" }
  | { type: "close" }
  /** ↓: відкрити список, далі — наступний варіант (з останнього — на перший) */
  | { type: "next"; count: number }
  /** ↑: попередній варіант (з першого чи без активного — на останній) */
  | { type: "prev"; count: number }
  | { type: "hover"; index: number }
  /** Варіанти змінились (новий пошук) — підсвітка скидається */
  | { type: "reset" };

export const COMBOBOX_CLOSED: ComboboxState = { open: false, active: -1 };

export function comboboxReducer(state: ComboboxState, action: ComboboxAction): ComboboxState {
  switch (action.type) {
    case "open":
      return state.open ? state : { open: true, active: -1 };
    case "close":
      return COMBOBOX_CLOSED;
    case "next":
      if (!state.open) return { open: true, active: action.count > 0 ? 0 : -1 };
      return { open: true, active: action.count > 0 ? (state.active + 1) % action.count : -1 };
    case "prev":
      if (action.count === 0) return { open: true, active: -1 };
      return { open: true, active: state.active <= 0 ? action.count - 1 : state.active - 1 };
    case "hover":
      return { ...state, active: action.index };
    case "reset":
      return { ...state, active: -1 };
  }
}
