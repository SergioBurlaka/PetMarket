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
          isFooter ? "size-11 rounded-[14px]" : "size-10 rounded-xl sm:size-[52px] sm:rounded-2xl"
        }`}
      >
        <PawLogo size={isFooter ? 26 : 30} className={isFooter ? undefined : "size-[22px] sm:size-[30px]"} />
      </span>
      <span className="flex flex-col leading-none">
        <span className={`font-extrabold tracking-tight ${isFooter ? "text-2xl text-white" : "text-xl text-navy sm:text-[28px]"}`}>
          MY PETS
        </span>
        <span
          className={`mt-1 font-bold ${isFooter ? "text-xs tracking-[3px] text-pink" : "text-[10px] tracking-[2.5px] text-coral sm:text-[13px] sm:tracking-[3px]"}`}
        >
          SHOP
        </span>
      </span>
    </span>
  );
}
