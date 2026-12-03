// Копірайт під формою входу (admin.components.afterLogin, після «Повернутися на сайт»).
// Рік — поточний: серверний компонент рахує його на кожен запит сторінки входу.

export default function LoginFooter() {
  return <p className="mps-login-footer">© {new Date().getFullYear()} My Pets Shop · Запоріжжя</p>;
}
