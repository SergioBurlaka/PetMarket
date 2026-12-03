import { TextPage, textPageMetadata } from "@/components/content/TextPage";

// /terms — текстова сторінка з адмінки (колекція pages)
export const generateMetadata = () => textPageMetadata("terms");

export default function TermsPage() {
  return <TextPage slug="terms" />;
}
