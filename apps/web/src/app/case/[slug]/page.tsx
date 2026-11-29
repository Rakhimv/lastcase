import { notFound } from "next/navigation";
import { Difficulty } from "@/components/difficulty";
import { EvidenceBoardDemo } from "@/components/evidence-board-demo";
import { getMockCase, mockCases } from "@/lib/mock-cases";

export function generateStaticParams() {
  return mockCases.map((c) => ({ slug: c.slug }));
}

export default async function CasePage(props: PageProps<"/case/[slug]">) {
  const { slug } = await props.params;
  const c = getMockCase(slug);
  if (!c) notFound();

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      {/* Шапка папки дела */}
      <div className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-ink pb-6">
        <div>
          <div className="text-xs uppercase tracking-[0.3em] text-ink-soft">
            Case #{c.caseNumber} · Confidential
          </div>
          <h1 className="mt-2 font-display text-4xl uppercase sm:text-5xl">{c.title}</h1>
        </div>
        <div className="flex items-center gap-4 text-xs uppercase tracking-widest text-ink-soft">
          <Difficulty level={c.difficulty} />
          <span>{c.topics.join(" · ")}</span>
        </div>
      </div>

      <p className="mt-6 max-w-3xl leading-relaxed">{c.brief}</p>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_20rem]">
        {/* TODO: Monaco + автокомплит по схеме, результаты из runner'а */}
        <section>
          <h2 className="text-xs uppercase tracking-[0.3em] text-ink-soft">Запрос</h2>
          <textarea
            className="mt-3 h-48 w-full resize-y border border-line bg-paper-2 p-4 text-sm outline-none focus:border-ink"
            defaultValue={"SELECT *\nFROM ...\nLIMIT 20;"}
            spellCheck={false}
          />
          <div className="mt-3 border border-dashed border-line p-6 text-center text-xs uppercase tracking-widest text-ink-soft">
            Здесь будет распечатка результата
          </div>
        </section>

        <aside>
          <h2 className="text-xs uppercase tracking-[0.3em] text-ink-soft">Этапы</h2>
          <ol className="mt-3 space-y-3">
            {c.stages.map((s, i) => (
              <li key={s.id} className="border-l-2 border-line pl-3">
                <div className="text-[10px] uppercase tracking-widest text-ink-soft">
                  {String(i + 1).padStart(2, "0")} · {s.title}
                </div>
                <div className="text-sm">{s.question}</div>
              </li>
            ))}
          </ol>
        </aside>
      </div>

      <section className="mt-14">
        <h2 className="mb-3 text-xs uppercase tracking-[0.3em] text-ink-soft">Доска улик</h2>
        <EvidenceBoardDemo stages={c.stages} />
      </section>
    </div>
  );
}
