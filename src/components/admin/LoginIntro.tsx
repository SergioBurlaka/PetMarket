// Заголовок сторінки входу (admin.components.beforeLogin). Payload рендерить його між логотипом і
// формою, без спільної обгортки з формою — у «картку» їх об'єднує сітка в custom.scss.

export default function LoginIntro() {
  return (
    <div className="mps-login-intro">
      <h1 className="mps-login-intro__title">Вхід для персоналу</h1>
      <p className="mps-login-intro__text">Адмінка магазину: товари, залишки, замовлення.</p>
    </div>
  );
}
