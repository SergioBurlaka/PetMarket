// Лапка контуром — іконка тварини «dog» і запасна іконка заглушки фото (placeholderIcon)
const PAW = "M12 13c-2.5 0-5 3-5 5.2 0 1.5 1.2 2.3 2.5 2.3 1 0 1.6-.5 2.5-.5s1.5.5 2.5.5c1.3 0 2.5-.8 2.5-2.3C17 16 14.5 13 12 13zM6.5 9a1.5 2 0 1 0 0 4 1.5 2 0 0 0 0-4zM10 5.5a1.5 2 0 1 0 0 4 1.5 2 0 0 0 0-4zM14 5.5a1.5 2 0 1 0 0 4 1.5 2 0 0 0 0-4zM17.5 9a1.5 2 0 1 0 0 4 1.5 2 0 0 0 0-4z";

const paths = {
  pin: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
  grid: "M4.5 3h4A1.5 1.5 0 0 1 10 4.5v4A1.5 1.5 0 0 1 8.5 10h-4A1.5 1.5 0 0 1 3 8.5v-4A1.5 1.5 0 0 1 4.5 3zM15.5 3h4A1.5 1.5 0 0 1 21 4.5v4a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 14 8.5v-4A1.5 1.5 0 0 1 15.5 3zM4.5 14h4a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 8.5 21h-4A1.5 1.5 0 0 1 3 19.5v-4A1.5 1.5 0 0 1 4.5 14zM15.5 14h4a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-4a1.5 1.5 0 0 1 1.5-1.5z",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-3.5-3.5",
  heart: "M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z",
  user: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c1.2-4 4.4-6 8-6s6.8 2 8 6",
  bag: "M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8L5 8zM9 10V6a3 3 0 0 1 6 0v4",
  chevron: "M9 6l6 6-6 6",
  arrow: "M5 12h14M13 6l6 6-6 6",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  image: "M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM9 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM21 16l-5-5-8 8",
  truck: "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM17 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  repeat: "M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5",
  card: "M5 6h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM3 10h18M7 15h4",
  dog: PAW,
  paw: PAW,
  cat: "M5 20V9l2-5 3 4h4l3-4 2 5v11zM9.5 13h.01M14.5 13h.01M11 16.5h2",
  bird: "M4 14c4 0 6-2 7-6a4 4 0 0 1 8 1l2 1-2 1c0 5-4 8-9 8-3 0-5-2-6-5zM15 8.5h.01",
  fish: "M3 12c3-4 7-5 10-5 4 0 7 3 8 5-1 2-4 5-8 5-3 0-7-1-10-5zM3 12l-1-3M3 12l-1 3M16 11h.01",
  leaf: "M5 19c0-8 5-14 14-14 0 9-6 14-14 14zM5 19l7-7",
  mouse: "M6 16a6 6 0 0 1 12 0zM8 10a3 3 0 1 1 3-3M16 10a3 3 0 1 0-3-3M18 16c2 0 3 1 3 3",
  tag: "M3 12V4h8l10 10-8 8zM7.5 8h.01",
  star: "M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z",
  box: "M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8",
  percent: "M6 18L18 6M7 7h.01M17 17h.01",
  bowl: "M3 11h18a9 6 0 0 1-18 0zM8 7c0-2 1-3 2-3M13 7c0-2 1-3 2-3",
  bone: "M7 9a2 2 0 1 1 2-3l6 6a2 2 0 1 1 3 2 2 2 0 1 1-2 3l-6-6a2 2 0 1 1-3-2z",
  ball: "M12 3a9 9 0 1 0 .01 0zM3.5 9c5 1 12 1 17 0M3.5 15c5-1 12-1 17 0",
  leash: "M7 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM10 10l9 9M16 19h3v-3",
  pill: "M10 4l10 10a4 4 0 0 1-6 6L4 10a4 4 0 0 1 6-6zM7 13l6-6",
  brush: "M14 4l6 6-8 8-6-6zM6 12l-3 7 7-3",
  sand: "M4 20h16l-2-10H6zM8 10V6a4 4 0 0 1 8 0v4",
  bed: "M3 18v-6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v6M3 15h18M7 9V7a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2",
  store: "M4 10l2-5h12l2 5M4 10v9h16v-9M4 10h16M9 19v-5h6v5",
  scale: "M4 20h16M6 20l2-9h8l2 9M12 11V6M9 6h6M12 3v3",
  check: "M5 12l5 5L20 7",
  instagram: "M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM17.5 6.5h.01",
  route: "M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6 15V9a4 4 0 0 1 4-4h6M18 9v6a4 4 0 0 1-4 4H8",
  close: "M6 6l12 12M18 6L6 18",
  filter: "M4 6h16M7 12h10M10 18h4",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  clock: "M12 3a9 9 0 1 0 .01 0zM12 7v5l3 2",
  info: "M12 3a9 9 0 1 0 .01 0zM12 11v6M12 7.5h.01",
  back: "M19 12H5M11 6l-6 6 6 6",
  edit: "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4",
  settings: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v2M12 19v2M4.2 7.5l1.7 1M18.1 15.5l1.7 1M4.2 16.5l1.7-1M18.1 8.5l1.7-1",
  logout: "M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9",
} as const;

export type IconName = keyof typeof paths;

/** Іконки з CMS приходять рядком — перевіряємо, що така є, перш ніж малювати */
export const isIconName = (name: unknown): name is IconName =>
  typeof name === "string" && Object.hasOwn(paths, name);

/** Іконка з CMS або запасна, якщо такої нема */
export const iconOr = (name: unknown, fallback: IconName): IconName => (isIconName(name) ? name : fallback);

type IconProps = {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
};

export function Icon({ name, size = 20, strokeWidth = 1.8, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={paths[name]} />
    </svg>
  );
}

export function StarSolid({ size = 14, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 2l2.6 6.6L21 9.3l-5 4.4 1.5 6.8L12 17l-5.5 3.5L8 13.7 3 9.3l6.4-.7z" />
    </svg>
  );
}

export function PawLogo({ size = 26, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <ellipse cx="6" cy="10" rx="2" ry="2.6" />
      <ellipse cx="10" cy="6" rx="2" ry="2.6" />
      <ellipse cx="14" cy="6" rx="2" ry="2.6" />
      <ellipse cx="18" cy="10" rx="2" ry="2.6" />
      <path d="M12 11c-3 0-6 3.6-6 6.2 0 1.8 1.4 2.8 3 2.8 1.2 0 2-.6 3-.6s1.8.6 3 .6c1.6 0 3-1 3-2.8C18 14.6 15 11 12 11z" />
    </svg>
  );
}
