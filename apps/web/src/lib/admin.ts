import { DraftError, loadDraft } from "./case-drafts";
import type { CaseStatus, Draft } from "./draft-types";
import { getMetaPool } from "./meta-db";
import { caseIdPattern as uuid } from "./published-cases";

/** Запросы админки. Роль проверяют страницы и actions, сюда приходят уже админы */

export type Role = "player" | "author" | "admin";
export type AdminUser = { id: string; email: string; role: Role; blocked: boolean; createdAt: string; cases: number; published: number };

const PAGE = 100;

export async function listUsers(search: string): Promise<{ users: AdminUser[]; total: number }> {
  const { rows } = await getMetaPool().query<AdminUser & { total: number }>(
    `SELECT u.id, u.email, u.role, u.blocked_at IS NOT NULL AS blocked,
       to_char(u.created_at AT TIME ZONE 'Europe/Moscow', 'DD.MM.YYYY') AS "createdAt",
       (SELECT count(*)::int FROM cases c WHERE c.author_id = u.id) AS cases,
       (SELECT count(*)::int FROM cases c WHERE c.author_id = u.id AND c.status = 'published') AS published,
       count(*) OVER ()::int AS total
     FROM users u WHERE strpos(lower(u.email), lower($1)) > 0
     ORDER BY u.created_at DESC, u.id LIMIT ${PAGE}`,
    [search.trim().slice(0, 254)],
  );
  return { users: rows, total: rows[0]?.total ?? 0 };
}

export async function setRole(adminId: string, userId: string, role: Role): Promise<void> {
  if (!uuid.test(userId) || !["player", "author", "admin"].includes(role)) throw new DraftError("Пользователь не найден.");
  // себя не трогаем: так на сайте всегда остаётся хотя бы один админ
  if (userId === adminId) throw new DraftError("Свою роль изменить нельзя. Попросите другого админа.");
  const { rowCount } = await getMetaPool().query("UPDATE users SET role = $2 WHERE id = $1", [userId, role]);
  if (!rowCount) throw new DraftError("Пользователь не найден.");
}

/** Заблокированный теряет все входы сразу, а его токены MCP перестают работать */
export async function setBlocked(adminId: string, userId: string, blocked: boolean): Promise<void> {
  if (!uuid.test(userId)) throw new DraftError("Пользователь не найден.");
  if (userId === adminId) throw new DraftError("Себя заблокировать нельзя.");
  const { rowCount } = await getMetaPool().query(
    `WITH changed AS (
       UPDATE users SET blocked_at = CASE WHEN $2 THEN now() END WHERE id = $1 AND (role <> 'admin' OR NOT $2) RETURNING id
     ), closed AS (
       DELETE FROM auth_sessions WHERE $2 AND user_id IN (SELECT id FROM changed)
     )
     SELECT id FROM changed`,
    [userId, blocked],
  );
  if (!rowCount) throw new DraftError("Админа заблокировать нельзя: сначала смените ему роль.");
}

export type AdminCase = { id: string; title: string; brief: string; status: CaseStatus; author: string; authorBlocked: boolean; stages: number; updatedAt: string };

export async function listCases(status: CaseStatus): Promise<AdminCase[]> {
  const { rows } = await getMetaPool().query<AdminCase>(
    `SELECT c.id, c.title, c.brief, c.status, u.email AS author, u.blocked_at IS NOT NULL AS "authorBlocked",
       (SELECT count(*)::int FROM stages s WHERE s.case_id = c.id) AS stages,
       to_char(c.updated_at AT TIME ZONE 'Europe/Moscow', 'DD.MM.YYYY HH24:MI') AS "updatedAt"
     FROM cases c JOIN users u ON u.id = c.author_id WHERE c.status = $1
     ORDER BY c.updated_at ${status === "review" ? "ASC" : "DESC"}, c.id LIMIT ${PAGE}`,
    [status],
  );
  return rows;
}

export async function countCases(): Promise<Record<CaseStatus, number>> {
  const { rows } = await getMetaPool().query<{ status: CaseStatus; count: number }>(
    "SELECT status, count(*)::int AS count FROM cases GROUP BY status",
  );
  return { draft: 0, review: 0, published: 0, ...Object.fromEntries(rows.map((row) => [row.status, row.count])) };
}

export async function getCaseForReview(caseId: string): Promise<{ draft: Draft; author: string } | null> {
  const draft = await loadDraft(caseId, null);
  // черновики — личное дело автора, пока он не отправил их на проверку
  if (!draft || draft.status === "draft") return null;
  const { rows: [row] } = await getMetaPool().query<{ author: string }>(
    "SELECT u.email AS author FROM cases c JOIN users u ON u.id = c.author_id WHERE c.id = $1", [caseId],
  );
  return row ? { draft, author: row.author } : null;
}

/** version — что именно видел админ: если дело за это время сменили, публиковать нельзя */
export async function approveCase(caseId: string, version: string): Promise<void> {
  if (!uuid.test(caseId)) throw new DraftError("Дело не найдено.");
  const { rowCount } = await getMetaPool().query(
    `UPDATE cases SET status = 'published', updated_at = clock_timestamp()
     WHERE id = $1 AND status = 'review' AND updated_at = $2::timestamptz`, [caseId, version],
  );
  if (!rowCount) throw new DraftError("Дело изменилось или его уже проверили. Обновите страницу.");
}

/** Возвращает автору дело с проверки или снимает опубликованное. Причину увидит автор */
export async function returnCase(caseId: string, note: string): Promise<void> {
  const reason = note.trim();
  if (!uuid.test(caseId)) throw new DraftError("Дело не найдено.");
  if (!reason) throw new DraftError("Напишите автору, что исправить.");
  if (reason.length > 2000) throw new DraftError("Пояснение — не длиннее 2000 символов.");
  const { rowCount } = await getMetaPool().query(
    `UPDATE cases SET status = 'draft', published_stages = NULL, review_note = $2, updated_at = clock_timestamp()
     WHERE id = $1 AND status IN ('review', 'published')`, [caseId, reason],
  );
  if (!rowCount) throw new DraftError("Дело уже в черновиках у автора.");
}
