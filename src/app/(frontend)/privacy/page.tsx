import { TextPage, textPageMetadata } from "@/components/content/TextPage";

// /privacy — текстова сторінка з адмінки (колекція pages)
export const generateMetadata = () => textPageMetadata("privacy");

export default function PrivacyPage() {
  return <TextPage slug="privacy" />;
}
