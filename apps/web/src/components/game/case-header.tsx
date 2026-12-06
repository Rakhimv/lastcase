import Image from "next/image";
import { Pushpin, Scribble } from "@/components/decor";

export function CaseHeader({ caseNumber, title, tagline, image }: { caseNumber: string; title: string; tagline: string; image?: string }) {
  return (
    <div className="flex min-h-[118px] min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-3 sm:flex-nowrap">
      <div className="shrink-0">
        <div className="paper relative inline-block -rotate-3 rounded-[3px] px-3 py-1 font-display text-[13px] font-extrabold uppercase tracking-[0.12em] !text-red">
          <Pushpin className="-left-3 -top-4 w-8" />
          Дело №{caseNumber}
        </div>
        <h1 className="mt-1.5 font-display text-[28px] font-semibold sm:text-[34px] leading-[1.05] tracking-tight text-white">{title}</h1>
        <Scribble className="mt-0.5 h-3.5 w-full" />
      </div>
      <p className="max-w-md text-[15px] leading-relaxed text-[#e9ded0] sm:border-l-2 sm:border-dashed sm:border-white/20 sm:py-2 sm:pl-6">{tagline}</p>
      <div className="ml-auto hidden shrink-0 items-center min-[1500px]:flex">
        {image && (
          <div className="relative w-36 -rotate-[4deg] bg-[#efe8dc] p-1.5 shadow-[3px_8px_16px_rgba(0,0,0,.6)]">
            <Pushpin className="-top-3 right-0 z-10 w-8" />
            <div className="relative aspect-[4/3]">
              <Image src={image} alt="" fill sizes="144px" className="object-cover" />
            </div>
          </div>
        )}
        <div className="relative -ml-2 w-[92px] rotate-[7deg] bg-[#efe8dc] p-1.5 shadow-[3px_8px_16px_rgba(0,0,0,.6)]">
          <div className="relative aspect-[3/4]">
            <Image src="/assets/fingerprint.webp" alt="" fill sizes="92px" className="object-cover" />
          </div>
        </div>
      </div>
    </div>
  );
}
