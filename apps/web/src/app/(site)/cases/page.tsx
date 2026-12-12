import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { getPublishedCards } from "@/lib/published-cases";
import { Scribble } from "@/components/decor";
import { PhotoPile } from "@/components/site/photo-pile";
import { CaseCatalog } from "@/components/site/case-catalog";
import { getCases, toCaseCard } from "@/lib/cases";
import { SOON_CASES } from "@/lib/soon-cases";

export const metadata: Metadata = { title: "Дела — LastCase" };

async function Catalog() {
  await connection();
  const cards = await getPublishedCards().catch(error => {
    console.error("Не удалось загрузить опубликованные дела", error);
    return null;
  });
  return (
    <>
      {!cards && <p role="status">Авторские дела временно недоступны.</p>}
      <CaseCatalog cases={[...(cards ?? []), ...getCases().map(toCaseCard)]} soon={SOON_CASES} />
    </>
  );
}

export default function CasesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-7 sm:px-6 sm:pt-9">
      <div className="mb-7 flex items-center gap-8">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-10 gap-y-3">
          <div>
            <h1 className="animate-rise font-display text-[52px] font-bold leading-none text-white">Дела</h1>
            <Scribble className="animate-scribble mt-1 h-3.5 w-full" />
          </div>
          <p className="animate-rise max-w-sm border-l-2 [animation-delay:90ms] border-dashed border-white/20 pl-6 text-[16px] leading-relaxed text-[#e9ded0]">
            Выбирайте дело, изучайте данные и раскрывайте преступления с помощью SQL.
          </p>
        </div>
        <PhotoPile className="hidden w-[400px] shrink-0 xl:block" />
      </div>
      <Suspense fallback={<p role="status">Загружаем дела…</p>}>
        <Catalog />
      </Suspense>
    </div>
  );
}
