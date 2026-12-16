import { beforeEach, describe, expect, it, vi } from "vitest";

// Без БД: перевіряємо, з якими параметрами йде запит до Payload
const find = vi.fn();
vi.mock("payload", () => ({ getPayload: async () => ({ find }) }));
vi.mock("@payload-config", () => ({ default: {} }));
vi.mock("@/lib/productView", () => ({ toProductCard: (doc: { id: number }) => ({ id: String(doc.id) }) }));
// Дерево категорій (іконка заглушки фото) — з кешу, не окремим запитом до products
vi.mock("./catalog", () => ({ getCategoryTree: async () => ({ byId: new Map(), children: new Map() }) }));

const { findFavoriteCards } = await import("./favorites");
const { PUBLISHED } = await import("./filters");

describe("findFavoriteCards", () => {
  beforeEach(() => {
    find.mockReset();
    find.mockResolvedValue({ docs: [{ id: 3 }] });
  });

  it("лише опубліковані, з доступами відвідувача — неопубліковані не повертаються", async () => {
    await expect(findFavoriteCards(["3", "12"])).resolves.toEqual([{ id: "3" }]);
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "products",
        where: { and: [PUBLISHED, { id: { in: [3, 12] } }] },
        overrideAccess: false,
      }),
    );
    expect(find).toHaveBeenCalledTimes(1);
  });

  it("порожній список — без запиту", async () => {
    await expect(findFavoriteCards([])).resolves.toEqual([]);
    expect(find).not.toHaveBeenCalled();
  });
});
