"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { ImportedTable, QueryResponse } from "@lastcase/shared";
import { createToken, revokeToken } from "@/lib/api-tokens";
import { getCurrentUser } from "@/lib/auth-session";
import * as drafts from "@/lib/case-drafts";
import type { CasePatch, Draft, DraftIssue, StagePatch } from "@/lib/draft-types";
import { buildTable, parseTable } from "@/lib/import-table";

/** Тонкая обёртка над lib/case-drafts: кто пришёл, что сделать, как показать ошибку */
export type Result<T = null> = { ok: true; data: T } | { ok: false; error: string };

async function asAuthor<T>(work: (userId: string) => Promise<T>): Promise<Result<T>> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "author" && user.role !== "admin") return { ok: false, error: "Нужна роль автора." };
  try {
    return { ok: true, data: await work(user.id) };
  } catch (error) {
    if (error instanceof drafts.DraftError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "Не получилось. Попробуйте ещё раз." };
  }
}

/** Ошибки разбора таблицы понятны автору — показываем их как есть */
function readTable(build: () => ImportedTable): ImportedTable {
  try {
    return build();
  } catch (error) {
    throw new drafts.DraftError((error as Error).message);
  }
}

function refreshLists(caseId: string) {
  revalidatePath("/author/cases");
  revalidatePath("/cases");
  revalidatePath(`/case/${caseId}`);
}

export async function createCaseAction(_previous: string, form: FormData): Promise<string> {
  const result = await asAuthor((user) => drafts.createCase(user, String(form.get("title") ?? "")));
  if (!result.ok) return result.error;
  revalidatePath("/author/cases");
  redirect(`/author/cases/${result.data}`);
}

export async function deleteCaseAction(caseId: string): Promise<Result> {
  return asAuthor(async (user) => {
    await drafts.deleteCase(user, caseId);
    revalidatePath("/author/cases");
    return null;
  });
}

/** null — с версии known ничего не изменилось */
export async function loadDraftAction(caseId: string, known: string | null): Promise<Result<Draft | null>> {
  return asAuthor(async (user) => {
    if (known && (await drafts.getVersion(user, caseId)) === known) return null;
    const draft = await drafts.getDraft(user, caseId);
    if (!draft) throw new drafts.DraftError("Дело не найдено.");
    return draft;
  });
}

export async function updateCaseAction(caseId: string, patch: CasePatch) {
  return asAuthor((user) => drafts.updateCase(user, caseId, patch));
}

export async function addStageAction(caseId: string, title: string) {
  return asAuthor((user) => drafts.addStage(user, caseId, { title }));
}

export async function updateStageAction(caseId: string, stageId: string, patch: StagePatch) {
  return asAuthor((user) => drafts.updateStage(user, caseId, stageId, patch));
}

export async function deleteStageAction(caseId: string, stageId: string) {
  return asAuthor((user) => drafts.deleteStage(user, caseId, stageId));
}

export async function reorderStagesAction(caseId: string, order: string[]) {
  return asAuthor((user) => drafts.reorderStages(user, caseId, order));
}

export async function saveTableAction(caseId: string, previousName: string, name: string, columns: string[], rows: (string | null)[][]) {
  return asAuthor(async (user) => {
    const table = readTable(() => buildTable(name, columns, rows));
    return { ...(await drafts.saveTable(user, caseId, table, previousName)), table };
  });
}

export async function importTableAction(caseId: string, name: string, csv: string) {
  return asAuthor((user) => drafts.saveTable(user, caseId, readTable(() => parseTable(name, csv))));
}

export async function deleteTableAction(caseId: string, name: string) {
  return asAuthor((user) => drafts.deleteTable(user, caseId, name));
}

export async function saveCoverAction(caseId: string, form: FormData) {
  return asAuthor(async (user) => {
    const file = form.get("cover");
    if (!(file instanceof File) || !file.size) throw new drafts.DraftError("Выберите изображение.");
    return drafts.saveCover(user, caseId, await file.arrayBuffer());
  });
}

export async function runQueryAction(caseId: string, sql: string): Promise<Result<QueryResponse>> {
  return asAuthor((user) => drafts.runQuery(user, caseId, sql));
}

export async function checkCaseAction(caseId: string): Promise<Result<DraftIssue[]>> {
  return asAuthor((user) => drafts.checkCase(user, caseId));
}

export async function publishCaseAction(caseId: string): Promise<Result<drafts.Published>> {
  return asAuthor(async (user) => {
    const result = await drafts.publishCase(user, caseId);
    if (!result.issues.length) refreshLists(caseId);
    return result;
  });
}

export async function unpublishCaseAction(caseId: string): Promise<Result> {
  return asAuthor(async (user) => {
    await drafts.unpublishCase(user, caseId);
    refreshLists(caseId);
    return null;
  });
}

export async function createTokenAction(name: string): Promise<Result<string>> {
  return asAuthor(async (user) => {
    const token = await createToken(user, name);
    revalidatePath("/author/cases");
    return token;
  });
}

export async function revokeTokenAction(id: string): Promise<Result> {
  return asAuthor(async (user) => {
    await revokeToken(user, id);
    revalidatePath("/author/cases");
    return null;
  });
}
