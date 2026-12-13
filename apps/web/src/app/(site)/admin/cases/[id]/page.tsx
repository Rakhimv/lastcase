import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { ReviewActions } from "@/components/admin/review-actions";
import { CasePreview, SchemaPreview, StagePreview } from "@/components/studio/preview";
import { getCaseForReview } from "@/lib/admin";
import { listDatasets } from "@/lib/case-drafts";
import { requireAdmin } from "@/lib/require-admin";

export const metadata: Metadata = { title: "Проверка дела — админка LastCase" };

type Params = Pick<PageProps<"/admin/cases/[id]">, "params">;

export default function ReviewPage({ params }: Params) {
  return (
    <AdminShell current="cases">
      <Review params={params} />
    </AdminShell>
  );
}

async function Review({ params }: Params) {
  await requireAdmin();
  const found = await getCaseForReview((await params).id);
  if (!found) notFound();
  const { draft, author } = found;
  const published = draft.status === "published";
  const dataset = draft.tables.length ? undefined : listDatasets().find((d) => d.slug === draft.datasetSlug);

  return (
    <>
      <Link href={published ? "/admin?status=published" : "/admin"} className="text-[15px] text-[#f4ead8]/75 underline underline-offset-4 hover:text-white">
        Назад к списку
      </Link>
      <h2 className="mt-3 break-words text-2xl font-bold sm:text-3xl">{draft.title}</h2>
      <p className="mt-1 break-all text-[15px] text-[#f4ead8]/70">Автор: {author}</p>
      <ReviewActions caseId={draft.id} version={draft.version} published={published} />

      <div className="mt-7 grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="grid gap-5">
          <CasePreview draft={draft} coverUrl={draft.hasCover ? `/admin/cases/${draft.id}/cover` : null} hideBrief />
          <section className="panel p-4">
            <h3 className="mb-3 text-lg font-bold">Таблицы</h3>
            {dataset && <p className="mb-3 text-[15px] text-ink-soft">Готовый набор «{dataset.title}»</p>}
            <SchemaPreview schema={dataset?.schema ?? draft.tables.map((t) => ({ name: t.name, description: "", columns: t.columns }))} />
          </section>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
          <section className="panel p-5">
            <h3 className="text-lg font-bold">Фабула</h3>
            <p className="mt-2 whitespace-pre-line break-words leading-relaxed">{draft.brief}</p>
          </section>
          {draft.stages.map((stage) => (
            <section key={stage.id} className="panel grid grid-cols-[minmax(0,1fr)] gap-5 p-5 xl:grid-cols-2">
              <h3 className="break-words text-lg font-bold xl:col-span-2">Этап {stage.position}. {stage.title}</h3>
              <StagePreview stage={stage} />
              <dl className="grid content-start gap-4 text-[15px]">
                <div>
                  <dt className="text-ink-soft">Ответ</dt>
                  <dd className="break-words font-bold">{stage.answer}</dd>
                </div>
                <div>
                  <dt className="text-ink-soft">Решение</dt>
                  <dd><pre className="mt-1 whitespace-pre-wrap break-words rounded-lg bg-black/35 p-3 font-mono text-sm">{stage.referenceSql}</pre></dd>
                </div>
                {stage.hints.length > 0 && (
                  <div>
                    <dt className="text-ink-soft">Подсказки</dt>
                    <dd><ol className="mt-1 list-decimal space-y-1 break-words pl-5">{stage.hints.map((hint, i) => <li key={i}>{hint}</li>)}</ol></dd>
                  </div>
                )}
              </dl>
            </section>
          ))}
          {draft.tables.map((table) => (
            <details key={table.name} className="panel p-5">
              <summary className="font-bold">Данные {table.name}, строк: {table.rows.length}</summary>
              <div className="paper-scroll mt-3 max-h-[420px] overflow-auto">
                <table className="w-full text-left text-sm">
                  <thead><tr>{table.columns.map((c) => <th key={c.name} className="border-b border-paper-line p-2 font-mono">{c.name}</th>)}</tr></thead>
                  <tbody>
                    {table.rows.slice(0, 200).map((row, i) => (
                      <tr key={i}>{row.map((cell, j) => <td key={j} className="border-b border-paper-line p-2">{cell}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {table.rows.length > 200 && <p className="mt-2 text-sm text-ink-soft">Показаны первые 200 строк.</p>}
            </details>
          ))}
        </div>
      </div>
    </>
  );
}
