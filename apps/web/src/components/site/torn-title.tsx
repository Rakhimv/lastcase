import type { ReactNode } from "react";
import { Pushpin, Scribble } from "@/components/decor";

/** Заголовок блока: полоска рваной бумаги на кнопке */
export function TornTitle({ children, pin = true, className = "" }: { children: ReactNode; pin?: boolean; className?: string }) {
  return (
    <div className={`relative w-fit drop-shadow-[0_6px_8px_rgba(0,0,0,.45)] ${className}`}>
      {pin && <Pushpin className="-left-3 -top-5 z-10 w-12" />}
      <div className="paper torn rounded-none px-9 pb-3 pt-3.5">
        <h2 className="font-display text-[26px] font-extrabold italic leading-none">{children}</h2>
        <Scribble className="mt-1 h-2.5 w-full" />
      </div>
    </div>
  );
}
