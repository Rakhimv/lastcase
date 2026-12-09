import { Suspense } from "react";
import { createHash } from "node:crypto";
import Link from "next/link";
import Loading from "../loading";
import { DeleteDraft } from "../delete-draft";
import { CoverForm, PublishForm } from "./publication-forms";
import { DeleteTableForm, TableForm } from "./table-form";
import type { ImportedTable } from "@lastcase/shared";
import { getCases } from "@/lib/cases";
import { caseIdPattern } from "@/lib/published-cases";
import { notFound, redirect } from "next/navigation";
import { AccountCard } from "@/components/account-card";
import { getCurrentUser } from "@/lib/auth-session";
import { getMetaPool } from "@/lib/meta-db";
import { BriefForm } from "./brief-form";
import { StageForm } from "./stage-form";
import { CaseTitleForm } from "../case-title-form";
import { StageSolutionForm } from "./stage-solution-form";
import { StageHints } from "./stage-hints";
import { StageEvidenceForm } from "./stage-evidence-form";

type CasePageProps = {
    params: Promise<{ id: string }>;
};

export default function AuthorCasePage({ params }: CasePageProps) {
    return (
        <Suspense fallback={<Loading />}>
            <DraftEditor params={params} />
        </Suspense>
    );
}

async function DraftEditor({ params }: CasePageProps) {
    const user = await getCurrentUser();
    if (!user) redirect("/login");

    if (user.role !== "author" && user.role !== "admin") notFound();

    const { id } = await params;
    if (!caseIdPattern.test(id)) notFound();

    const result = await getMetaPool().query<{ title: string; brief: string; cover_webp: Buffer | null; dataset_slug: string | null; custom_tables: Record<string, ImportedTable> }>(
        `SELECT title, brief, cover_webp, custom_tables, dataset_slug
        FROM cases
        WHERE id = $1 AND author_id = $2 AND status = 'draft'`,
        [id, user.id],
    );

    const draft = result.rows[0];
    if (!draft) notFound();

    const { rows: stages } = await getMetaPool().query<{
        id: string;
        position: number;
        title: string;
        question: string;
        answer: string;
        reference_sql: string;
        hints: string[];
        evidence_title: string;
        evidence_description: string;
        evidence_icon: string | null;
        evidence_image: string | null;
    }>(
        `SELECT s.id, s.position, s.title, s.question, s.answer, s.reference_sql,
        s.evidence_title, s.evidence_description, s.evidence_icon, s.evidence_image,
        ARRAY(
                SELECT h.body
                FROM hints AS h
                WHERE h.stage_id = s.id
                ORDER BY h.position
            ) AS hints
        FROM stages AS s
        JOIN cases AS c ON c.id = s.case_id
        WHERE c.id = $1 AND c.author_id = $2 AND c.status = 'draft'
        ORDER BY s.position`,
        [id, user.id],
    );

    return (
        <AccountCard title={draft.title}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <Link href="/profile" className="btn min-h-11">Выйти из редактора</Link>
                <DeleteDraft id={id} title={draft.title} />
            </div>
            <CaseTitleForm draft={{ id, title: draft.title }} />
            <CoverForm id={id} preview={draft.cover_webp ? `data:image/webp;base64,${draft.cover_webp.toString("base64")}` : undefined} />
            <BriefForm caseId={id} initialBrief={draft.brief} />
            <details className="draft-panel mt-6 border-t border-paper-line pt-5">
                <summary className="text-xl font-bold">Свои таблицы ({Object.keys(draft.custom_tables).length})</summary>
                {Object.values(draft.custom_tables).map(table => (
                    <details key={table.name} className="draft-panel mt-3">
                        <summary className="break-words font-semibold">{table.name} · строк: {table.rows.length}</summary>
                        <TableForm key={createHash("sha256").update(JSON.stringify(table)).digest("hex")} id={id} table={table} />
                        <DeleteTableForm id={id} name={table.name} />
                    </details>
                ))}
                <details className="draft-panel mt-3" key={Object.keys(draft.custom_tables).length}>
                    <summary className="font-semibold">Добавить таблицу</summary>
                    <TableForm id={id} />
                </details>
            </details>
            <section className="mt-6 border-t border-paper-line pt-5">
                <h2 className="text-xl font-bold">Этапы расследования</h2>

                {stages.length > 0 && (
                    <ol className="mt-3 space-y-3">
                        {stages.map((stage) => (
                            <li key={stage.id}>
                                <details className="draft-panel">
                                    <summary className="font-semibold">
                                        {stage.position}. {stage.title}
                                    </summary>

                                    <StageForm caseId={id} stage={stage} />

                                    <StageHints caseId={id} stageId={stage.id} hints={stage.hints} />

                                    <StageSolutionForm
                                        caseId={id}
                                        stageId={stage.id}
                                        answer={stage.answer}
                                        referenceSql={stage.reference_sql}
                                    />

                                    <StageEvidenceForm
                                        caseId={id}
                                        stageId={stage.id}
                                        title={stage.evidence_title}
                                        description={stage.evidence_description}
                                        icon={stage.evidence_icon}
                                        image={stage.evidence_image}
                                    />
                                </details>
                            </li>
                        ))}
                    </ol>
                )}

                <details className="draft-panel mt-4" key={stages.length}>
                    <summary className="font-semibold">Новый этап</summary>
                    <StageForm caseId={id} />
                </details>
            </section>
            <PublishForm id={id} hasTables={Object.keys(draft.custom_tables).length > 0} previousDataset={draft.dataset_slug}
                datasets={getCases().map(({ slug, title }) => ({ slug, title }))} />
        </AccountCard>
    );
}
