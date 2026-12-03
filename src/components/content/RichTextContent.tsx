// Текст сторінки з Lexical (колекція pages): заголовки H2/H3, абзаци, списки, жирний, посилання.
// Вигляд — клас .rich-text у globals.css на дизайн-токенах (без плагіна typography).

import type { SerializedEditorState } from "@payloadcms/richtext-lexical/lexical";
import { type JSXConvertersFunction, LinkJSXConverter, RichText } from "@payloadcms/richtext-lexical/react";

/** Внутрішнє посилання на іншу сторінку (документ pages) → /{slug}; без slug — на головну */
const internalDocToHref: Parameters<typeof LinkJSXConverter>[0]["internalDocToHref"] = ({ linkNode }) => {
  const doc = linkNode.fields.doc?.value;
  const slug = doc && typeof doc === "object" && "slug" in doc && typeof doc.slug === "string" ? doc.slug : null;
  return slug ? `/${slug}` : "/";
};

const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  ...LinkJSXConverter({ internalDocToHref }),
});

export function RichTextContent({ data }: { data: SerializedEditorState }) {
  return <RichText data={data} converters={converters} className="rich-text" disableIndent disableTextAlign />;
}
