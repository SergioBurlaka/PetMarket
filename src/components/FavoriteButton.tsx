"use client";

// Кнопка «обране» — на картці (кругла біла поверх фото) і на сторінці товару (контурна поруч із «У кошик»).
// Стан у localStorage (src/lib/favorites/store.ts); до гідратації — «не в обраному», як на сервері.

import { favoriteIndex, useFavorite } from "@/lib/favorites/store";

type FavoriteButtonProps = {
  productId: string;
  variant: "card" | "page";
  /**
   * Товар щойно прибрали з обраного (сторінка «Обране» показує тост «Повернути»).
   * index — його місце в списку до прибирання, щоб повернути туди ж.
   */
  onRemoved?: (productId: string, index: number) => void;
};

const variantClass = {
  // z-10 — над розтягнутим посиланням картки товару
  card: "absolute right-2.5 top-2.5 z-10 size-11 bg-white",
  page: "size-14 shrink-0 border border-line-strong bg-white",
};

export function FavoriteButton({ productId, variant, onRemoved }: FavoriteButtonProps) {
  const [isFav, toggle] = useFavorite(productId);
  return (
    <button
      type="button"
      aria-label={isFav ? "Прибрати з обраного" : "Додати в обране"}
      aria-pressed={isFav}
      data-favorite-id={productId}
      onClick={() => {
        // Місце в списку — до перемикання: після нього товару в списку вже нема
        const index = favoriteIndex(productId);
        toggle();
        if (isFav) onRemoved?.(productId, index);
      }}
      className={`flex items-center justify-center rounded-full transition ${variantClass[variant]} ${
        isFav ? "text-coral" : "text-navy hover:text-coral"
      }`}
    >
      <svg
        width={variant === "page" ? 22 : 18}
        height={variant === "page" ? 22 : 18}
        viewBox="0 0 24 24"
        fill={isFav ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" />
      </svg>
    </button>
  );
}
