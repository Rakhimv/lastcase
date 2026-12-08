"use server";

import { isCorrectAnswer, type Evidence, type ImportedTable, type QueryResponse } from "@lastcase/shared";
import { getMetaPool } from "@/lib/meta-db";
import { caseIdPattern, getPlayableCase } from "@/lib/published-cases";
import { queryDataset } from "@/lib/query-dataset";

// TODO: ответы и подсказки переедут в мета-API, контракт оставить тем же

export async function runQuery(slug: string, sql: string): Promise<QueryResponse> {
  if (caseIdPattern.test(slug)) {
    const { rows: [dataset] } = await getMetaPool().query<{ custom_tables: Record<string, ImportedTable> }>(
      "SELECT custom_tables FROM cases WHERE id = $1 AND dataset_slug = 'custom' AND status = 'published'", [slug],
    );
    if (!dataset) return { columns: [], rows: [], rowCount: 0, truncated: false, durationMs: 0,
      error: { code: "NOT_FOUND", message: "Дело недоступно" } };
    return queryDataset(slug, sql, Object.values(dataset.custom_tables));
  }
  return queryDataset(slug, sql);
}

export type AnswerResult = { correct: true; evidence: Evidence } | { correct: false };

export async function checkAnswer(slug: string, stageId: number, answer: string): Promise<AnswerResult> {
  const stage = (await getPlayableCase(slug))?.manifest.stages.find((s) => s.id === stageId);
  if (!stage || !isCorrectAnswer(stage, answer.slice(0, 200))) return { correct: false };
  return { correct: true, evidence: stage.evidence };
}

export async function getHint(slug: string, stageId: number, level: number): Promise<string | null> {
  const stage = (await getPlayableCase(slug))?.manifest.stages.find((s) => s.id === stageId);
  return stage?.hints[level] ?? null;
}
