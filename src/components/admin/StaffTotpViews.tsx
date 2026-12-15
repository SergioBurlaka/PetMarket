// Екрани 2FA плагіна payload-totp з кнопкою «Вийти» в картці. Плагін не має місця для своїх
// компонентів, тож викликаємо його view і дописуємо кнопку останньою дитиною MinimalTemplate.
// Підключення — staffTotpViews у src/plugins/staffTotp.ts; перевіряти при оновленні плагіна.

import { cloneElement, type ReactElement, type ReactNode } from "react";
import { TOTPSetup, TOTPVerify } from "payload-totp/rsc";

import TotpLogoutButton from "./TotpLogoutButton";

type ViewArgs = Parameters<typeof TOTPSetup>[0];

function withLogout(view: ReactElement<{ children?: ReactNode }>) {
  return cloneElement(view, undefined, view.props.children, <TotpLogoutButton key="logout" />);
}

export function StaffTotpSetup(args: ViewArgs) {
  return withLogout(TOTPSetup(args) as ReactElement<{ children?: ReactNode }>);
}

export function StaffTotpVerify(args: Parameters<typeof TOTPVerify>[0]) {
  return withLogout(TOTPVerify(args) as ReactElement<{ children?: ReactNode }>);
}
