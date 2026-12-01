import { PawLogo } from "./Icon";

type LogoProps = { variant?: "header" | "footer" };

// Логотип: темно-синя лапка на рожевому квадраті + «MY PETS SHOP»
export function Logo({ variant = "header" }: LogoProps) {
  const isFooter = variant === "footer";
  return (
    <span className="flex items-center gap-3">
      <span
        className={`flex shrink-0 items-center justify-center bg-pink text-navy ${
          isFooter ? "size-11 rounded-[14px]" : "size-[52px] rounded-2xl"
        }`}
      >
        <PawLogo size={isFooter ? 26 : 30} />
      </span>
      <span className="flex flex-col leading-none">
        <span className={`font-extrabold tracking-tight ${isFooter ? "text-2xl text-white" : "text-[28px] text-navy"}`}>
          MY PETS
        </span>
        <span className={`mt-1 font-bold tracking-[3px] ${isFooter ? "text-xs text-pink" : "text-[13px] text-coral"}`}>SHOP</span>
      </span>
    </span>
  );
}
