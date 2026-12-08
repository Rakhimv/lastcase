"use server";

import { isCorrectAnswer, type Evidence, type QueryResponse } from "@lastcase/shared";
import { cookies } from "next/headers";
import { getPlayableCase } from "@/lib/published-cases";
import { runOnRunner } from "@/lib/runner-client";

// TODO: ответы и подсказки переедут в мета-API, контракт оставить тем же

export async function runQuery(slug: string, sql: string): Promise<QueryResponse> {
  if (sql.length > 10_000) {
    return {
      columns: [], rows: [], rowCount: 0, truncated: false, durationMs: 0,
      error: { code: "TOO_LONG", message: "Запрос слишком длинный" },
    };
  }
  // Есть RUNNER_URL — настоящая песочница (services/runner + Postgres в Docker).
  // Нет — dev-песочница на PGlite, чтобы фронт работал без Docker.
  const runnerUrl = process.env.RUNNER_URL;
  if (runnerUrl) return runOnRunner(runnerUrl, slug, sql, await playerId());
  const { runSandboxQuery } = await import("@/lib/dev-sandbox");
  return runSandboxQuery(slug, sql);
}

/** Анонимный id игрока до появления авторизации — для лимитов runner'а */
async function playerId(): Promise<string> {
  const jar = await cookies();
  let id = jar.get("lc_pid")?.value;
  if (!id) {
    id = crypto.randomUUID();
    jar.set("lc_pid", id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  }
  return id;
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
