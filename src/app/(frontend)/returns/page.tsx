import { TextPage, textPageMetadata } from "@/components/content/TextPage";

// /returns — текстова сторінка з адмінки (колекція pages)
export const generateMetadata = () => textPageMetadata("returns");

export default function ReturnsPage() {
  return <TextPage slug="returns" />;
}
