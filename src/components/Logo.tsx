import { PawLogo } from "./Icon";

type LogoProps = { variant?: "header" | "footer" };

// Логотип: темно-синя лапка на рожевому квадраті + «MY PETS SHOP»
export function Logo({ variant = "header" }: LogoProps) {
  const isFooter = variant === "footer";
  return (
    <span className="flex items-center gap-3">
      {/* У шапці < 640px — менший (два ряди шапки, поруч кнопки «Обране» й «Кошик») */}
      <span
        className={`flex shrink-0 items-center justify-center bg-pink text-navy ${
          isFooter ? "size-11 rounded-xl" : "size-10 rounded-xl sm:size-[52px] sm:rounded-2xl"
        }`}
      >
        <PawLogo size={isFooter ? 26 : 30} className={isFooter ? undefined : "size-[22px] sm:size-[30px]"} />
      </span>
      {/* leading-none — на кожному рядку: text-* ставить свою висоту рядка, від батька вона не успадковується */}
      <span className="flex flex-col">
        <span className={`font-extrabold leading-none tracking-tight ${isFooter ? "text-xl text-white" : "text-lg text-navy sm:text-2xl"}`}>
          MY PETS
        </span>
        <span
          className={`mt-1 font-bold leading-none ${isFooter ? "text-xs tracking-[3px] text-pink" : "text-xs tracking-[2.5px] text-coral sm:tracking-[3px]"}`}
        >
          SHOP
        </span>
      </span>
    </span>
  );
}
