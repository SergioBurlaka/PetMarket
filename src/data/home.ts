import type { IconName } from "@/components/Icon";

// Тимчасові дані для макета. Значення в [дужках] потрібно замінити реальними.

export type Category = { label: string; href: string; icon: IconName; tone: "pink" | "lavender" | "powder" | "mist" | "coral" };

export const categories: Category[] = [
  { label: "Собаки", href: "#", icon: "dog", tone: "pink" },
  { label: "Коти", href: "#", icon: "cat", tone: "lavender" },
  { label: "Птахи", href: "#", icon: "bird", tone: "powder" },
  { label: "Акваріумістика", href: "#", icon: "fish", tone: "powder" },
  { label: "Тераріумістика", href: "#", icon: "leaf", tone: "lavender" },
  { label: "Гризуни", href: "#", icon: "mouse", tone: "pink" },
  { label: "Акції", href: "#", icon: "percent", tone: "coral" },
  { label: "Новинки", href: "#", icon: "star", tone: "mist" },
  { label: "Бренди", href: "#", icon: "tag", tone: "mist" },
  { label: "Уцінка", href: "#", icon: "box", tone: "mist" },
];

export type QuickCategory = { label: string; href: string; icon: IconName; tone: "pink" | "lavender" | "powder" };

export const quickCategories: QuickCategory[] = [
  { label: "Корм для собак", href: "#", icon: "bowl", tone: "pink" },
  { label: "Корм для котів", href: "#", icon: "bowl", tone: "lavender" },
  { label: "Ласощі", href: "#", icon: "bone", tone: "powder" },
  { label: "Наповнювачі", href: "#", icon: "sand", tone: "pink" },
  { label: "Іграшки", href: "#", icon: "ball", tone: "lavender" },
  { label: "Амуніція", href: "#", icon: "leash", tone: "powder" },
  { label: "Ветаптека", href: "#", icon: "pill", tone: "pink" },
  { label: "Догляд і грумінг", href: "#", icon: "brush", tone: "lavender" },
];

export const deals = [
  { label: "Корми", discount: "до −[X]%" },
  { label: "Іграшки", discount: "до −[X]%" },
  { label: "Наповнювачі", discount: "до −[X]%" },
];

export type Pet = "dog" | "cat" | "rodent";
export type Badge = "hit" | "sale" | "new";

export type Product = {
  id: string;
  name: string;
  brand: string;
  price: string;
  rating: string;
  reviews: string;
  pet: Pet;
  badge: Badge;
  tone: "pink" | "lavender" | "powder";
};

export const products: Product[] = [
  { id: "1", name: "Сухий корм для дорослих собак, 3 кг", brand: "[Бренд]", price: "[ціна]", rating: "[рейтинг]", reviews: "[N]", pet: "dog", badge: "hit", tone: "pink" },
  { id: "2", name: "Вологий корм для котів, набір 12 шт", brand: "[Бренд]", price: "[ціна]", rating: "[рейтинг]", reviews: "[N]", pet: "cat", badge: "sale", tone: "lavender" },
  { id: "3", name: "Шлейка для собак, розмір M", brand: "[Бренд]", price: "[ціна]", rating: "[рейтинг]", reviews: "[N]", pet: "dog", badge: "new", tone: "powder" },
  { id: "4", name: "Комкуючий наповнювач, 10 л", brand: "[Бренд]", price: "[ціна]", rating: "[рейтинг]", reviews: "[N]", pet: "cat", badge: "hit", tone: "pink" },
  { id: "5", name: "Лежанка кругла плюшева, 60 см", brand: "[Бренд]", price: "[ціна]", rating: "[рейтинг]", reviews: "[N]", pet: "cat", badge: "new", tone: "lavender" },
  { id: "6", name: "Зерновий корм для хом'яків, 500 г", brand: "[Бренд]", price: "[ціна]", rating: "[рейтинг]", reviews: "[N]", pet: "rodent", badge: "hit", tone: "powder" },
];

export const benefits: { title: string; text: string; icon: IconName; tone: "pink" | "lavender" | "powder" }[] = [
  { title: "Доставка сьогодні", text: "Замовте до [час] — привеземо в той самий день.", icon: "truck", tone: "pink" },
  { title: "Підписка на корм", text: "Автоматична доставка улюбленого корму та знижка −[X]% на кожне замовлення.", icon: "repeat", tone: "lavender" },
  { title: "Дисконтна картка", text: "Бонуси з кожної покупки в магазинах і на сайті.", icon: "card", tone: "powder" },
];

export const brands = ["[Бренд 1]", "[Бренд 2]", "[Бренд 3]", "[Бренд 4]", "[Бренд 5]", "[Бренд 6]"];

export const footerColumns = [
  { title: "Покупцям", links: ["Доставка і оплата", "Повернення товару", "Дисконтна програма", "Питання та відповіді"] },
  { title: "Каталог", links: ["Собакам", "Котам", "Гризунам і птахам", "Акваріумістика"] },
  { title: "Компанія", links: ["Про нас", "Магазини на карті", "Вакансії", "Контакти"] },
];
