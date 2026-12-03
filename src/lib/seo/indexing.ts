// Вимикач індексації: пошуковики бачать сайт лише там, де це ввімкнули явно (бойовий домен).
// Тестовий сервер чи локальна копія без SITE_INDEXING закриті — випадково потрапити в пошук не можуть.

import type { Metadata } from "next";

type Robots = { index: boolean; follow: boolean };

/** Повністю закрито: не індексувати сторінку й не ходити за посиланнями */
export const CLOSED_ROBOTS: Robots = { index: false, follow: false };

/**
 * SITE_INDEXING=on вмикає індексацію. Регістр і пробіли по краях не важать («ON » теж on):
 * значення ставлять руками в налаштуваннях хостингу. Усе інше (порожньо, off, true, 1) — вимкнено.
 */
export const indexingEnabled = (env: Record<string, string | undefined>): boolean =>
  env.SITE_INDEXING?.trim().toLowerCase() === "on";

/** Читається на кожен виклик, у рантаймі: образ, зібраний без змінної, не «запам'ятає» її з build */
export const siteIndexing = (): boolean => indexingEnabled(process.env);

/**
 * robots для сторінки, яку закрито й на бойовому домені (кошик, пошук, фільтри):
 * індексація вимкнена — сторінка теж «noindex, nofollow», як решта сайту, а не «follow».
 */
export const pageRobots = (robots: Robots, indexing = siteIndexing()): Metadata["robots"] =>
  indexing ? robots : CLOSED_ROBOTS;
