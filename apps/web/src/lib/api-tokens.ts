import { createHash, randomBytes } from "node:crypto";
import { DraftError } from "./case-drafts";
import { getMetaPool } from "./meta-db";
import { caseIdPattern as uuid } from "./published-cases";

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export type ApiToken = { id: string; name: string; createdAt: string; lastUsedAt: string | null };

export async function listTokens(userId: string): Promise<ApiToken[]> {
  const { rows } = await getMetaPool().query<ApiToken>(
    `SELECT id, name, to_char(created_at, 'DD.MM.YYYY') AS "createdAt", to_char(last_used_at, 'DD.MM.YYYY') AS "lastUsedAt"
     FROM api_tokens WHERE user_id = $1 ORDER BY created_at DESC`, [userId],
  );
  return rows;
}

/** Возвращает сам токен — показать его можно только один раз */
export async function createToken(userId: string, name: string): Promise<string> {
  const label = name.trim().slice(0, 60);
  if (!label) throw new DraftError("Введите название токена.");
  const token = `lc_${randomBytes(32).toString("hex")}`;
  const { rowCount } = await getMetaPool().query(
    `INSERT INTO api_tokens (user_id, name, token_hash)
     SELECT $1, $2, $3 WHERE (SELECT count(*) FROM api_tokens WHERE user_id = $1) < 10`,
    [userId, label, hash(token)],
  );
  if (!rowCount) throw new DraftError("Можно держать до 10 токенов. Отзовите лишний.");
  return token;
}

export async function revokeToken(userId: string, id: string): Promise<void> {
  if (!uuid.test(id)) return;
  await getMetaPool().query("DELETE FROM api_tokens WHERE id = $1 AND user_id = $2", [id, userId]);
}

/** Автор по токену. Роль и блокировку смотрим каждый раз: сняли роль — токен перестал работать */
export async function getTokenAuthor(token: string): Promise<string | null> {
  if (!/^lc_[a-f0-9]{64}$/.test(token)) return null;
  const { rows: [row] } = await getMetaPool().query<{ userId: string }>(
    `UPDATE api_tokens t SET last_used_at = now() FROM users u
     WHERE t.token_hash = $1 AND u.id = t.user_id AND u.role IN ('author', 'admin') AND u.blocked_at IS NULL
     RETURNING u.id AS "userId"`, [hash(token)],
  );
  return row?.userId ?? null;
}
