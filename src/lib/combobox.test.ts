import { describe, expect, it } from "vitest";

import { COMBOBOX_CLOSED, comboboxReducer } from "./combobox";

describe("comboboxReducer", () => {
  it("↓ на закритому списку відкриває його й підсвічує перший варіант", () => {
    expect(comboboxReducer(COMBOBOX_CLOSED, { type: "next", count: 3 })).toEqual({ open: true, active: 0 });
    expect(comboboxReducer(COMBOBOX_CLOSED, { type: "next", count: 0 })).toEqual({ open: true, active: -1 });
  });

  it("↓ / ↑ ходять по колу", () => {
    const open = { open: true, active: 2 };
    expect(comboboxReducer(open, { type: "next", count: 3 })).toEqual({ open: true, active: 0 });
    expect(comboboxReducer({ open: true, active: 0 }, { type: "prev", count: 3 })).toEqual({ open: true, active: 2 });
    expect(comboboxReducer({ open: true, active: -1 }, { type: "prev", count: 3 })).toEqual({ open: true, active: 2 });
    expect(comboboxReducer({ open: true, active: 1 }, { type: "prev", count: 3 })).toEqual({ open: true, active: 0 });
  });

  it("відкриття не скидає вже відкритий список; Esc / вибір закривають", () => {
    const state = { open: true, active: 1 };
    expect(comboboxReducer(state, { type: "open" })).toBe(state);
    expect(comboboxReducer(COMBOBOX_CLOSED, { type: "open" })).toEqual({ open: true, active: -1 });
    expect(comboboxReducer(state, { type: "close" })).toEqual(COMBOBOX_CLOSED);
  });

  it("наведення мишею підсвічує, нові результати скидають підсвітку", () => {
    expect(comboboxReducer({ open: true, active: -1 }, { type: "hover", index: 4 })).toEqual({ open: true, active: 4 });
    expect(comboboxReducer({ open: true, active: 4 }, { type: "reset" })).toEqual({ open: true, active: -1 });
  });
});
