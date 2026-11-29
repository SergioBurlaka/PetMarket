import type { Metadata } from "next";
import { Onest } from "next/font/google";
import "./globals.css";

const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "PetMarket — зоомагазин для собак, котів і не тільки",
  description:
    "Корми, ласощі, амуніція та іграшки для домашніх тварин з доставкою по Україні.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uk">
      <body className={`${onest.variable} antialiased`}>{children}</body>
    </html>
  );
}
