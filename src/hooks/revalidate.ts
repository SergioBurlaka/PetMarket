// Хуки Payload, що скидають кеш сайту після змін в адмінці — щоб нова ціна, залишок чи акція
// з'являлися без деплою. Самі теги й виклик Next — лише в src/lib/cache.ts.
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook, RequestContext } from "payload";

import { type CacheTag, invalidate } from "@/lib/cache";

/** Передай у `context` операції, щоб не скидати кеш (seed, масові імпорти поза Next). */
export const DISABLE_REVALIDATE = { disableRevalidate: true } as const;

const isDisabled = (context: RequestContext) => context.disableRevalidate === true;

/** afterChange + afterDelete для колекції: скидають указані теги. */
export function revalidateCollection(tags: CacheTag[]) {
  const afterChange: CollectionAfterChangeHook = ({ doc, req }) => {
    if (!isDisabled(req.context)) invalidate(tags);
    return doc;
  };
  const afterDelete: CollectionAfterDeleteHook = ({ doc, req }) => {
    if (!isDisabled(req.context)) invalidate(tags);
    return doc;
  };
  return { afterChange: [afterChange], afterDelete: [afterDelete] };
}

/** afterChange для global. */
export function revalidateGlobal(tags: CacheTag[]): GlobalAfterChangeHook[] {
  return [
    ({ doc, req }) => {
      if (!isDisabled(req.context)) invalidate(tags);
      return doc;
    },
  ];
}
