import type { PoolClient } from "pg";
import sharp from "sharp";
import { isCorrectAnswer, MAX_DATASET_BYTES, type CaseStage, type ImportedTable, type QueryResponse } from "@lastcase/shared";
import { getCase, getCases } from "./cases";
import { findIssues, type CasePatch, type CaseStatus, type Dataset, type Draft, type DraftIssue, type DraftStage, type StagePatch } from "./draft-types";
import { evidenceIconLabels } from "./evidence-icon-labels";
import { getMetaPool } from "./meta-db";
import { caseIdPattern } from "./published-cases";
import { queryDataset } from "./query-dataset";

/**
 * Вся работа с черновиками дел. Сюда ходят и студия (server actions), и MCP:
 * правила, лимиты и проверка владельца одни на всех.
 * Понятные автору ошибки — DraftError, остальное считается сбоем.
 */
export class DraftError extends Error {}

const LIMITS = { title: 200, text: 10_000, short: 500, stages: 30, hints: 5, tables: 12 };

function text(value: string, limit: number, label: string): string {
  const trimmed = value.trim();
  if (trimmed.includes("\0")) throw new DraftError(`${label}: недопустимый символ.`);
  if (trimmed.length > limit) throw new DraftError(`${label}: не длиннее ${limit} символов.`);
  return trimmed;
}

function title(value: string, label: string): string {
  const result = text(value, LIMITS.title, label);
  if (!result) throw new DraftError(`${label}: не может быть пустым.`);
  return result;
}

export type Saved = { previous: string; version: string };

/** Правка черновика в транзакции: проверяет владельца, блокирует дело и меняет версию */
async function edit<T>(userId: string, caseId: string, change: (db: PoolClient) => Promise<T>): Promise<Saved & { result: T }> {
  if (!caseIdPattern.test(caseId)) throw new DraftError("Дело не найдено.");
  const db = await getMetaPool().connect();
  try {
    await db.query("BEGIN");
    const { rows: [old] } = await db.query<{ version: string }>(
      `SELECT updated_at::text AS version FROM cases
       WHERE id = $1 AND author_id = $2 AND status = 'draft' FOR UPDATE`,
      [caseId, userId],
    );
    if (!old) throw new DraftError("Черновик не найден: дело опубликовано или на проверке.");
    const result = await change(db);
    const { rows: [now] } = await db.query<{ version: string }>(
      "UPDATE cases SET updated_at = clock_timestamp() WHERE id = $1 RETURNING updated_at::text AS version",
      [caseId],
    );
    await db.query("COMMIT");
    return { previous: old.version, version: now.version, result };
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    db.release();
  }
}

export function listDatasets(): Dataset[] {
  return getCases().map(({ slug, title, schema }) => ({ slug, title, schema }));
}

export type CaseSummary = { id: string; title: string; brief: string; status: CaseStatus; reviewNote: string; stages: number; hasCover: boolean; version: string };

export async function listOwnCases(userId: string): Promise<CaseSummary[]> {
  const { rows } = await getMetaPool().query<CaseSummary>(
    `SELECT id, title, brief, status, review_note AS "reviewNote", cover_webp IS NOT NULL AS "hasCover", updated_at::text AS version,
       (SELECT count(*)::int FROM stages s WHERE s.case_id = c.id) AS stages
     FROM cases c WHERE author_id = $1
     ORDER BY updated_at DESC, id`,
    [userId],
  );
  return rows;
}

export async function getVersion(userId: string, caseId: string): Promise<string | null> {
  if (!caseIdPattern.test(caseId)) return null;
  const { rows: [row] } = await getMetaPool().query<{ version: string }>(
    "SELECT updated_at::text AS version FROM cases WHERE id = $1 AND author_id = $2", [caseId, userId],
  );
  return row?.version ?? null;
}

export function getDraft(userId: string, caseId: string): Promise<Draft | null> {
  return loadDraft(caseId, userId);
}

/** authorId = null — без проверки владельца, только для админки */
export async function loadDraft(caseId: string, authorId: string | null): Promise<Draft | null> {
  if (!caseIdPattern.test(caseId)) return null;
  // один запрос — один согласованный снимок дела и этапов
  const { rows: [row] } = await getMetaPool().query<Omit<Draft, "tables" | "stages"> & { tables: Record<string, ImportedTable>; stages: DraftStage[] | null }>(
    `SELECT c.id, c.title, c.brief, c.status, c.review_note AS "reviewNote", c.updated_at::text AS version, c.cover_webp IS NOT NULL AS "hasCover",
       c.dataset_slug AS "datasetSlug", c.custom_tables AS tables,
       (SELECT jsonb_agg(jsonb_build_object(
          'id', s.id, 'position', s.position, 'title', s.title, 'question', s.question,
          'answer', s.answer, 'referenceSql', s.reference_sql,
          'hints', ARRAY(SELECT h.body FROM hints h WHERE h.stage_id = s.id ORDER BY h.position),
          'evidenceTitle', s.evidence_title, 'evidenceDescription', s.evidence_description,
          'evidenceIcon', s.evidence_icon, 'evidenceImage', s.evidence_image) ORDER BY s.position)
        FROM stages s WHERE s.case_id = c.id) AS stages
     FROM cases c WHERE c.id = $1 AND ($2::uuid IS NULL OR c.author_id = $2)`,
    [caseId, authorId],
  );
  if (!row) return null;
  return {
    ...row,
    // 'custom' — служебная отметка о своих таблицах, а не готовый набор
    datasetSlug: row.datasetSlug && getCase(row.datasetSlug) ? row.datasetSlug : null,
    tables: Object.values(row.tables),
    stages: row.stages ?? [],
  };
}

async function requireDraft(userId: string, caseId: string): Promise<Draft> {
  const draft = await getDraft(userId, caseId);
  if (!draft) throw new DraftError("Дело не найдено.");
  return draft;
}

export async function createCase(userId: string, value: string): Promise<string> {
  const { rows: [row] } = await getMetaPool().query<{ id: string }>(
    "INSERT INTO cases (author_id, title) VALUES ($1, $2) RETURNING id", [userId, title(value, "Название дела")],
  );
  return row.id;
}

export function updateCase(userId: string, caseId: string, patch: CasePatch) {
  return edit(userId, caseId, async (db) => {
    if (patch.title !== undefined) await db.query("UPDATE cases SET title = $2 WHERE id = $1", [caseId, title(patch.title, "Название дела")]);
    if (patch.brief !== undefined) await db.query("UPDATE cases SET brief = $2 WHERE id = $1", [caseId, text(patch.brief, LIMITS.text, "Фабула")]);
    if (patch.datasetSlug !== undefined) {
      if (patch.datasetSlug !== null && !getCase(patch.datasetSlug)) throw new DraftError("Такого готового набора нет.");
      await db.query("UPDATE cases SET dataset_slug = $2 WHERE id = $1", [caseId, patch.datasetSlug]);
    }
  });
}

export async function deleteCase(userId: string, caseId: string): Promise<void> {
  if (!caseIdPattern.test(caseId)) throw new DraftError("Дело не найдено.");
  const { rowCount } = await getMetaPool().query(
    "DELETE FROM cases WHERE id = $1 AND author_id = $2 AND status = 'draft'", [caseId, userId],
  );
  if (!rowCount) throw new DraftError("Черновик недоступен для удаления.");
}

// ——— этапы ———

const STAGE_COLUMNS = {
  title: "title", question: "question", answer: "answer", referenceSql: "reference_sql",
  evidenceTitle: "evidence_title", evidenceDescription: "evidence_description",
  evidenceIcon: "evidence_icon", evidenceImage: "evidence_image",
} as const;

function stageValues(patch: StagePatch): [column: string, value: string | null][] {
  const values: [string, string | null][] = [];
  const put = (key: keyof typeof STAGE_COLUMNS, value: string | null) => values.push([STAGE_COLUMNS[key], value]);
  if (patch.title !== undefined) put("title", title(patch.title, "Название этапа"));
  if (patch.question !== undefined) put("question", text(patch.question, LIMITS.text, "Вопрос"));
  if (patch.answer !== undefined) put("answer", text(patch.answer, LIMITS.short, "Ответ"));
  if (patch.referenceSql !== undefined) put("referenceSql", text(patch.referenceSql, LIMITS.text, "SQL-решение"));
  if (patch.evidenceTitle !== undefined) put("evidenceTitle", text(patch.evidenceTitle, LIMITS.title, "Название улики"));
  if (patch.evidenceDescription !== undefined) put("evidenceDescription", text(patch.evidenceDescription, LIMITS.text, "Описание улики"));
  if (patch.evidenceIcon !== undefined) {
    if (patch.evidenceIcon !== null && !Object.hasOwn(evidenceIconLabels, patch.evidenceIcon)) throw new DraftError("Такой иконки улики нет.");
    put("evidenceIcon", patch.evidenceIcon);
  }
  if (patch.evidenceImage !== undefined) put("evidenceImage", text(patch.evidenceImage ?? "", 2000, "Картинка улики") || null);
  return values;
}

async function applyStage(db: PoolClient, caseId: string, stageId: string, patch: StagePatch) {
  const { rowCount } = await db.query("SELECT 1 FROM stages WHERE id = $1 AND case_id = $2", [stageId, caseId]);
  if (!rowCount) throw new DraftError("Этап не найден.");
  const values = stageValues(patch);
  if (values.length) {
    // имена столбцов — только из STAGE_COLUMNS, значения уходят параметрами
    await db.query(
      `UPDATE stages SET ${values.map(([column], i) => `${column} = $${i + 2}`).join(", ")} WHERE id = $1`,
      [stageId, ...values.map(([, value]) => value)],
    );
  }
  if (patch.hints) {
    const hints = patch.hints.map((hint) => text(hint, 2000, "Подсказка")).filter(Boolean);
    if (hints.length > LIMITS.hints) throw new DraftError(`Не больше ${LIMITS.hints} подсказок на этап.`);
    await db.query("DELETE FROM hints WHERE stage_id = $1", [stageId]);
    await db.query(
      "INSERT INTO hints (stage_id, position, body) SELECT $1, n, body FROM unnest($2::text[]) WITH ORDINALITY AS h(body, n)",
      [stageId, hints],
    );
  }
}

export function addStage(userId: string, caseId: string, stage: StagePatch & { title: string }) {
  return edit(userId, caseId, async (db) => {
    const { rows: [{ count }] } = await db.query<{ count: number }>("SELECT count(*)::int AS count FROM stages WHERE case_id = $1", [caseId]);
    if (count >= LIMITS.stages) throw new DraftError(`В деле может быть до ${LIMITS.stages} этапов.`);
    const { rows: [row] } = await db.query<{ id: string }>(
      `INSERT INTO stages (case_id, position, title)
       SELECT $1, COALESCE(MAX(position), 0) + 1, $2 FROM stages WHERE case_id = $1 RETURNING id`,
      [caseId, title(stage.title, "Название этапа")],
    );
    await applyStage(db, caseId, row.id, stage);
    return row.id;
  });
}

export function updateStage(userId: string, caseId: string, stageId: string, patch: StagePatch) {
  if (!caseIdPattern.test(stageId)) throw new DraftError("Этап не найден.");
  return edit(userId, caseId, (db) => applyStage(db, caseId, stageId, patch));
}

/** Расставляет этапы в порядке order. Сначала уводим номера вверх — иначе мешает UNIQUE (case_id, position) */
async function renumber(db: PoolClient, caseId: string, order: string[]) {
  await db.query("UPDATE stages SET position = position + 100000 WHERE case_id = $1", [caseId]);
  await db.query(
    "UPDATE stages s SET position = o.n FROM unnest($2::uuid[]) WITH ORDINALITY AS o(id, n) WHERE s.id = o.id AND s.case_id = $1",
    [caseId, order],
  );
}

async function stageIds(db: PoolClient, caseId: string) {
  const { rows } = await db.query<{ id: string }>("SELECT id FROM stages WHERE case_id = $1 ORDER BY position", [caseId]);
  return rows.map((row) => row.id);
}

export function deleteStage(userId: string, caseId: string, stageId: string) {
  return edit(userId, caseId, async (db) => {
    const ids = await stageIds(db, caseId);
    if (!ids.includes(stageId)) throw new DraftError("Этап не найден.");
    await db.query("DELETE FROM stages WHERE id = $1", [stageId]);
    await renumber(db, caseId, ids.filter((id) => id !== stageId));
  });
}

export function reorderStages(userId: string, caseId: string, order: string[]) {
  return edit(userId, caseId, async (db) => {
    const ids = await stageIds(db, caseId);
    if (order.length !== ids.length || new Set(order).size !== ids.length || !ids.every((id) => order.includes(id))) {
      throw new DraftError("Перечислите id всех этапов дела, каждый по одному разу.");
    }
    await renumber(db, caseId, order);
  });
}

// ——— таблицы ———

/** previousName — старое имя при переименовании */
export function saveTable(userId: string, caseId: string, table: ImportedTable, previousName = table.name) {
  return edit(userId, caseId, async (db) => {
    const { rows: [{ tables }] } = await db.query<{ tables: Record<string, ImportedTable> }>(
      "SELECT custom_tables AS tables FROM cases WHERE id = $1", [caseId],
    );
    if (previousName !== table.name && Object.hasOwn(tables, table.name)) throw new DraftError(`Таблица ${table.name} уже есть.`);
    delete tables[previousName];
    tables[table.name] = table;
    if (Object.keys(tables).length > LIMITS.tables) throw new DraftError(`В деле может быть до ${LIMITS.tables} таблиц.`);
    const json = JSON.stringify(tables);
    if (Buffer.byteLength(json) > MAX_DATASET_BYTES) throw new DraftError("Все таблицы дела вместе не должны превышать 512 КиБ.");
    await db.query("UPDATE cases SET custom_tables = $2::jsonb WHERE id = $1", [caseId, json]);
  });
}

export function deleteTable(userId: string, caseId: string, name: string) {
  return edit(userId, caseId, async (db) => {
    const { rowCount } = await db.query("UPDATE cases SET custom_tables = custom_tables - $2::text WHERE id = $1 AND custom_tables ? $2", [caseId, name]);
    if (!rowCount) throw new DraftError(`Таблицы ${name} в деле нет.`);
  });
}

// ——— обложка ———

export async function saveCover(userId: string, caseId: string, file: ArrayBuffer) {
  if (file.byteLength > 5 * 1024 * 1024) throw new DraftError("Размер обложки — до 5 МБ.");
  let cover: Buffer;
  try {
    const image = sharp(file, { limitInputPixels: 40_000_000 });
    const { format } = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(format ?? "")) throw new Error();
    cover = await image.rotate().resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  } catch {
    throw new DraftError("Не удалось прочитать изображение. Подойдёт PNG, JPEG или WebP.");
  }
  return edit(userId, caseId, async (db) => {
    await db.query("UPDATE cases SET cover_webp = $2 WHERE id = $1", [caseId, cover]);
  });
}

export async function getCover(userId: string, caseId: string): Promise<Buffer | null> {
  if (!caseIdPattern.test(caseId)) return null;
  const { rows: [row] } = await getMetaPool().query<{ cover: Buffer | null }>(
    "SELECT cover_webp AS cover FROM cases WHERE id = $1 AND author_id = $2", [caseId, userId],
  );
  return row?.cover ?? null;
}

// ——— проверка и публикация ———

async function query(draft: Draft, sql: string): Promise<QueryResponse> {
  const custom = draft.tables.length > 0;
  if (!custom && !draft.datasetSlug) throw new DraftError("Сначала добавьте таблицы или выберите готовый набор.");
  const run = () => queryDataset(custom ? "custom" : draft.datasetSlug!, sql, custom ? draft.tables : undefined);
  const result = await run();
  if (result.error?.code !== "RATE_LIMIT") return result;
  // runner пускает один запрос в секунду
  await new Promise((resolve) => setTimeout(resolve, 1050));
  return run();
}

export async function runQuery(userId: string, caseId: string, sql: string): Promise<QueryResponse> {
  if (!sql.trim()) throw new DraftError("Напишите запрос.");
  return query(await requireDraft(userId, caseId), sql);
}

/** Полная проверка: заполненность и выполнение SQL-решения каждого этапа */
async function checkDraft(draft: Draft): Promise<DraftIssue[]> {
  const issues = findIssues(draft);
  if (!draft.tables.length && !draft.datasetSlug) return issues;
  for (const stage of draft.stages) {
    if (!stage.referenceSql.trim() || !stage.answer.trim()) continue;
    const fail = (message: string) => issues.push({ where: { stageId: stage.id }, message: `Этап ${stage.position}: ${message}` });
    const result = await query(draft, stage.referenceSql);
    const value = result.rows[0]?.[0];
    if (result.error) fail(result.error.message);
    else if (result.rowCount !== 1 || value == null) fail(`решение должно вернуть одну строку с ответом в первом столбце, а вернуло строк: ${result.rowCount}`);
    else if (!isCorrectAnswer(stage, String(value))) fail(`решение вернуло «${value}», а в ответе указано «${stage.answer}»`);
  }
  return issues;
}

export async function checkCase(userId: string, caseId: string): Promise<DraftIssue[]> {
  return checkDraft(await requireDraft(userId, caseId));
}

export type Published = { status: CaseStatus; issues: DraftIssue[] };

/**
 * Дело админа публикуется сразу, остальные уходят на проверку.
 * Если есть замечания — возвращает их и ничего не меняет.
 */
export async function publishCase(userId: string, caseId: string): Promise<Published> {
  const draft = await requireDraft(userId, caseId);
  if (draft.status !== "draft") throw new DraftError("Дело уже опубликовано или на проверке.");
  const issues = await checkDraft(draft);
  if (issues.length) return { status: "draft", issues };

  const stages: CaseStage[] = draft.stages.map((stage) => ({
    id: stage.position, title: stage.title, question: stage.question, check: "value",
    answer: stage.answer, referenceSql: stage.referenceSql, hints: stage.hints,
    evidence: {
      title: stage.evidenceTitle, description: stage.evidenceDescription,
      ...(stage.evidenceIcon && { icon: stage.evidenceIcon }), ...(stage.evidenceImage && { image: stage.evidenceImage }),
    },
  }));
  // версия в условии: публикуем ровно то, что проверили
  const { rows: [row] } = await getMetaPool().query<{ status: CaseStatus }>(
    `UPDATE cases SET status = CASE WHEN (SELECT role FROM users WHERE id = $2) = 'admin' THEN 'published' ELSE 'review' END,
       review_note = '', dataset_slug = $3, published_stages = $4::jsonb, updated_at = clock_timestamp()
     WHERE id = $1 AND author_id = $2 AND status = 'draft' AND updated_at = $5::timestamptz
     RETURNING status`,
    [caseId, userId, draft.tables.length ? "custom" : draft.datasetSlug, JSON.stringify(stages), draft.version],
  );
  if (!row) throw new DraftError("Дело изменилось во время проверки. Попробуйте ещё раз.");
  return { status: row.status, issues: [] };
}

/** Снимает с публикации или отзывает с проверки */
export async function unpublishCase(userId: string, caseId: string): Promise<void> {
  if (!caseIdPattern.test(caseId)) throw new DraftError("Дело не найдено.");
  const { rowCount } = await getMetaPool().query(
    `UPDATE cases SET status = 'draft', published_stages = NULL, updated_at = clock_timestamp()
     WHERE id = $1 AND author_id = $2 AND status IN ('published', 'review')`, [caseId, userId],
  );
  if (!rowCount) throw new DraftError("Среди ваших опубликованных и проверяемых дел такого нет.");
}
