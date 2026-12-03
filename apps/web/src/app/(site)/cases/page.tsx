import type { Metadata } from "next";
import { Pushpin, Scribble } from "@/components/decor";
import { PhotoPile } from "@/components/site/photo-pile";
import { CaseCatalog } from "@/components/site/case-catalog";
import { getCases, toCaseCard } from "@/lib/cases";
import { SOON_CASES } from "@/lib/soon-cases";

export const metadata: Metadata = { title: "Дела — LastCase" };

export default function CasesPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-6 pb-16 pt-9">
      <div className="mb-7 flex items-center gap-8">
        <div className="relative min-w-0 flex-1 drop-shadow-[0_10px_14px_rgba(0,0,0,.5)]">
          <Pushpin className="-top-5 left-4 z-10 w-14" />
          <div className="paper torn flex flex-wrap items-center gap-x-10 gap-y-2 rounded-none px-16 py-7">
            <div>
              <h1 className="font-display text-[58px] font-black italic leading-none">Дела</h1>
              <Scribble className="mt-1 h-3.5 w-full" />
            </div>
            <p className="max-w-sm text-[17px] leading-snug">Выбирайте дело, изучайте данные и раскрывайте преступления с помощью SQL.</p>
          </div>
        </div>
        <PhotoPile className="hidden w-[400px] shrink-0 xl:block" />
      </div>
      <CaseCatalog cases={getCases().map(toCaseCard)} soon={SOON_CASES} />
    </div>
  );
}
