import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/cache", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/cache")>()),
  invalidate: vi.fn(),
}));

import { invalidate, TAGS } from "@/lib/cache";

import { DISABLE_REVALIDATE, revalidateCollection, revalidateGlobal } from "./revalidate";

// Хукам потрібні лише doc і req.context — решту аргументів Payload тут не імітуємо
const args = (context: Record<string, unknown> = {}) => ({ doc: { id: 1 }, req: { context } }) as never;

describe("revalidate hooks", () => {
  beforeEach(() => vi.mocked(invalidate).mockClear());

  it("скидає теги колекції після зміни й видалення", async () => {
    const hooks = revalidateCollection([TAGS.products]);
    expect(await hooks.afterChange[0](args())).toEqual({ id: 1 });
    await hooks.afterDelete[0](args());
    expect(invalidate).toHaveBeenCalledTimes(2);
    expect(invalidate).toHaveBeenCalledWith([TAGS.products]);
  });

  it("скидає тег global після зміни", async () => {
    await revalidateGlobal([TAGS.siteSettings])[0](args());
    expect(invalidate).toHaveBeenCalledWith([TAGS.siteSettings]);
  });

  it("не чіпає кеш, коли в context є disableRevalidate (seed)", async () => {
    const hooks = revalidateCollection([TAGS.products]);
    await hooks.afterChange[0](args(DISABLE_REVALIDATE));
    await hooks.afterDelete[0](args(DISABLE_REVALIDATE));
    await revalidateGlobal([TAGS.siteSettings])[0](args(DISABLE_REVALIDATE));
    expect(invalidate).not.toHaveBeenCalled();
  });
});
