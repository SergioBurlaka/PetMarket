import { TextPage, textPageMetadata } from "@/components/content/TextPage";

// /delivery — текстова сторінка з адмінки (колекція pages)
export const generateMetadata = () => textPageMetadata("delivery");

export default function DeliveryPage() {
  return <TextPage slug="delivery" />;
}
