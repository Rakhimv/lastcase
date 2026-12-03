import type { ReactNode } from "react";
import { Scribble } from "@/components/decor";

/** Заголовок блока: белый текст с красным росчерком, как в шапке дела */
export function SectionTitle({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`w-fit ${className}`}>
      <h2 className="font-display text-[28px] font-semibold leading-tight text-white">{children}</h2>
      <Scribble className="mt-1 h-2.5 w-full" />
    </div>
  );
}
