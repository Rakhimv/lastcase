import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { cache } from "react";
import { getMetaPool } from "./meta-db";

const SESSION_COOKIE = "lc_auth";
const SESSION_SECONDS = 7 * 24 * 60 * 60;

export async function createAuthSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + SESSION_SECONDS * 1000);

  await getMetaPool().query(
    `INSERT INTO auth_sessions (token_hash, user_id, expires_at)
     VALUES ($1, $2, $3)`,
    [tokenHash, userId, expiresAt],
  );

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    return null;
  }

  const tokenHash = createHash("sha256").update(token).digest("hex");

  const result = await getMetaPool().query<{
    id: string;
    email: string;
    role: "player" | "author" | "admin";
    created_at: Date;
  }>(
    `SELECT u.id, u.email, u.role, u.created_at
     FROM auth_sessions AS s
     JOIN users AS u ON u.id = s.user_id
     WHERE s.token_hash = $1
       AND s.expires_at > now()
       AND u.blocked_at IS NULL`,
    [tokenHash],
  );

  return result.rows[0] ?? null;
}

export type Viewer = { email: string };

/** Кто смотрит страницу — для шапки. База недоступна — показываем сайт как гостю, а не падаем */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  try {
    const user = await getCurrentUser();
    return user && { email: user.email };
  } catch (error) {
    unstable_rethrow(error);
    console.error("Не удалось узнать пользователя", error);
    return null;
  }
});

export async function deleteCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token && /^[a-f0-9]{64}$/.test(token)) {
    const tokenHash = createHash("sha256").update(token).digest("hex");

    await getMetaPool().query(
      "DELETE FROM auth_sessions WHERE token_hash = $1",
      [tokenHash],
    );
  }

  cookieStore.delete(SESSION_COOKIE);
}