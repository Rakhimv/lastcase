"use server";

import { isCorrectAnswer, type Evidence, type QueryResponse } from "@lastcase/shared";
import { runSandboxQuery } from "@/lib/dev-sandbox";
import { getMockCase } from "@/lib/mock-cases";

// TODO: заменить моки на мета-API + runner, контракт ответов оставить тем же

export async function runQuery(slug: string, sql: string): Promise<QueryResponse> {
  if (sql.length > 10_000) {
    return {
      columns: [], rows: [], rowCount: 0, truncated: false, durationMs: 0,
      error: { code: "TOO_LONG", message: "Запрос слишком длинный" },
    };
  }
  return runSandboxQuery(slug, sql);
}

export type AnswerResult = { correct: true; evidence: Evidence } | { correct: false };

export async function checkAnswer(slug: string, stageId: number, answer: string): Promise<AnswerResult> {
  const stage = getMockCase(slug)?.stages.find((s) => s.id === stageId);
  if (!stage || !isCorrectAnswer(stage, answer.slice(0, 200))) return { correct: false };
  return { correct: true, evidence: stage.evidence };
}

export async function getHint(slug: string, stageId: number, level: number): Promise<string | null> {
  const stage = getMockCase(slug)?.stages.find((s) => s.id === stageId);
  return stage?.hints[level] ?? null;
}
