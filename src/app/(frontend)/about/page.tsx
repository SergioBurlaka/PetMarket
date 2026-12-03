import { TextPage, textPageMetadata } from "@/components/content/TextPage";

// /about — текстова сторінка з адмінки (колекція pages)
export const generateMetadata = () => textPageMetadata("about");

export default function AboutPage() {
  return <TextPage slug="about" />;
}
