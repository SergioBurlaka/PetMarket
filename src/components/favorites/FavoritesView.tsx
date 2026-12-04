"use client";

// Сторінка «Обране»: id товарів — з localStorage, картки (ті самі, що в каталозі) — з сервера.
// Найновіші — першими. До гідратації й поки картки вантажаться — заглушки-квадрати:
// серверний знімок обраного порожній, «Тут поки порожньо» блимнуло б.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { favoritesTexts, removedNotice } from "@/config/favorites";
import { useIsClient } from "@/lib/cart/store";
import { productsCount } from "@/lib/catalog/text";
import { clearFavorites, restoreFavorite, useFavorites } from "@/lib/favorites/store";
import { toneAt } from "@/lib/homeView";

import { ClearListButton } from "../ClearListButton";
import { Icon } from "../Icon";
import { ProductCard } from "../ProductCard";
import { FavoriteRemovedToast, type RemovedFavorite } from "./FavoriteRemovedToast";
import { useFavoriteCards } from "./useFavoriteCards";

/** Скільки заглушок до гідратації: один ряд на десктопі */
const SKELETON_COUNT = 4;

const GRID = "grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4";
const IMAGE_SIZES = "(min-width: 1280px) 320px, (min-width: 768px) 30vw, 50vw";

export function FavoritesView() {
  const isClient = useIsClient();
  const ids = useFavorites();
  const { status, cards, removedCount, dismissRemoved, retry } = useFavoriteCards(ids, isClient);
  const [announcement, setAnnouncement] = useState("");
  const [removed, setRemoved] = useState<RemovedFavorite | null>(null);
  // Після «Так, очистити» кнопки зникають разом зі списком — фокус переводимо на порожній стан
  const [cleared, setCleared] = useState(false);
  // Після «Повернути» — фокус на серце поверненої картки (вона з'являється в наступному рендері)
  const focusAfterUndo = useRef<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const id = focusAfterUndo.current;
    if (!id) return;
    focusAfterUndo.current = null;
    document.querySelector<HTMLElement>(`[data-favorite-id="${id}"]`)?.focus();
  });

  const newestFirst = [...ids].reverse();
  const hasItems = isClient && ids.length > 0;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 pt-1">
        <div className="flex items-baseline gap-3.5">
          <h1 ref={headingRef} tabIndex={-1} className="text-[32px] font-bold leading-tight outline-none sm:text-[40px]">
            {favoritesTexts.title}
          </h1>
          {hasItems && <span className="text-base text-subtle">{productsCount(ids.length)}</span>}
        </div>
        {hasItems && (
          <ClearListButton
            variant="outline"
            texts={favoritesTexts.clear}
            onClear={() => {
              setCleared(true);
              setRemoved(null);
              dismissRemoved();
              clearFavorites();
            }}
            announce={setAnnouncement}
          />
        )}
      </div>

      {hasItems && (
        <p className="flex items-start gap-2 pb-5 text-[15px] text-muted">
          <Icon name="info" size={18} className="mt-0.5 shrink-0" />
          {favoritesTexts.storageNote}
        </p>
      )}

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {/* Область role="status" є в DOM завжди — інакше скрінрідер не оголосить щойно показану плашку */}
      <div role="status">
        {removedCount > 0 && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-error-line bg-error-soft py-1 pl-4 pr-1 text-[15px] text-error-ink">
            <span className="py-2">{removedNotice(removedCount)}</span>
            <button
              type="button"
              aria-label="Закрити повідомлення"
              onClick={() => {
                // Кнопка зникає разом із плашкою — фокус на заголовок, а не в body
                dismissRemoved();
                headingRef.current?.focus();
              }}
              className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-error-line/40"
            >
              <Icon name="close" size={16} strokeWidth={2.4} />
            </button>
          </div>
        )}
      </div>

      {!isClient ? (
        <SkeletonGrid count={SKELETON_COUNT} />
      ) : ids.length === 0 ? (
        <EmptyFavorites focusOnMount={cleared} />
      ) : (
        <>
          {status === "error" && (
            <div className="mb-5 flex flex-wrap items-center gap-3 text-[15px] text-muted">
              {favoritesTexts.loadError}
              <button type="button" onClick={retry} className="h-11 rounded-full border border-line-strong bg-white px-4 text-sm font-semibold text-navy hover:border-navy">
                {favoritesTexts.retry}
              </button>
            </div>
          )}
          <ul aria-busy={status === "loading"} aria-label={favoritesTexts.title} className={GRID}>
            {newestFirst.map((id, i) => {
              const card = cards.get(id);
              if (card) {
                return (
                  <li key={id}>
                    <ProductCard
                      product={card}
                      tone={toneAt(i)}
                      imageSizes={IMAGE_SIZES}
                      onFavoriteRemoved={(productId, index) => setRemoved({ id: productId, index, title: card.title })}
                    />
                  </li>
                );
              }
              // Ще не завантажено (або запит не вдався — тоді показує повідомлення вище)
              return status === "error" ? null : <SkeletonCard key={id} />;
            })}
          </ul>
          {status === "loading" && <p className="sr-only">{favoritesTexts.loading}</p>}
        </>
      )}

      <FavoriteRemovedToast
        item={removed}
        onUndo={(item) => {
          focusAfterUndo.current = item.id;
          restoreFavorite(item.id, item.index);
          setRemoved(null);
          setAnnouncement(favoritesTexts.undone);
        }}
        onClose={() => setRemoved(null)}
        onFocusLost={() => headingRef.current?.focus()}
      />
    </>
  );
}

function SkeletonGrid({ count }: { count: number }) {
  return (
    <>
      <p className="sr-only">{favoritesTexts.loading}</p>
      <ul aria-hidden="true" className={GRID}>
        {Array.from({ length: count }, (_, i) => (
          <SkeletonCard key={i} />
        ))}
      </ul>
    </>
  );
}

function SkeletonCard() {
  return (
    <li aria-hidden="true" className="flex flex-col gap-3">
      <span className="aspect-square animate-pulse rounded-3xl bg-mist-strong motion-reduce:animate-none" />
      <span className="h-4 w-1/3 rounded-full bg-mist-strong" />
      <span className="h-4 w-4/5 rounded-full bg-mist-strong" />
      <span className="h-6 w-1/2 rounded-full bg-mist-strong" />
    </li>
  );
}

function EmptyFavorites({ focusOnMount }: { focusOnMount: boolean }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusOnMount) headingRef.current?.focus();
  }, [focusOnMount]);

  return (
    <section className="mx-auto mt-4 flex max-w-[560px] flex-col items-center gap-4 rounded-[28px] bg-pink-soft px-6 py-12 text-center sm:px-10">
      <span className="flex size-[88px] items-center justify-center rounded-full bg-white text-coral">
        <Icon name="heart" size={42} strokeWidth={1.6} />
      </span>
      <h2 ref={headingRef} tabIndex={-1} className="text-[26px] font-bold outline-none">
        {favoritesTexts.emptyTitle}
      </h2>
      <p className="max-w-[400px] text-base leading-relaxed text-ink-soft">{favoritesTexts.emptyText}</p>
      <Link href="/catalog" className="mt-1.5 flex h-[50px] items-center gap-2 rounded-full bg-navy px-7 font-semibold text-white hover:bg-navy/90">
        {favoritesTexts.emptyCta}
        <Icon name="arrow" size={16} strokeWidth={2} />
      </Link>
    </section>
  );
}
