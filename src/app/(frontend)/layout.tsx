import type { Metadata } from "next";
import { Onest } from "next/font/google";
import "./globals.css";

const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "My Pets Shop — зоомагазин у Запоріжжі",
  description:
    "Корми, смаколики, одяг і аксесуари для собак, котів, папуг, гризунів і рибок. Самовивіз з 3 магазинів у Запоріжжі та доставка Новою Поштою.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Змінна шрифту — на <html>: --font-sans з @theme живе на :root і має бачити --font-onest
    <html lang="uk" className={onest.variable}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
