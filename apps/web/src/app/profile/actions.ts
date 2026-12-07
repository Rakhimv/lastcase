"use server";

import { redirect } from "next/navigation";
import { deleteCurrentSession, getCurrentUser } from "@/lib/auth-session";
import { getMetaPool } from "@/lib/meta-db";
import { hashPassword, verifyPassword } from "@/lib/password";

export async function logoutAction(): Promise<never> {
  await deleteCurrentSession();
  return redirect("/login");
}

export async function changePasswordAction(
  _previousMessage: string,
  formData: FormData,
): Promise<string> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const current = formData.get("currentPassword");
  const next = formData.get("newPassword");
  const confirmation = formData.get("confirmation");

  if (
    typeof current !== "string" ||
    typeof next !== "string" ||
    typeof confirmation !== "string"
  ) {
    return "Заполните все три поля.";
  }

  if (!current || current.length > 128) return "Проверьте текущий пароль.";
  if (next.length < 8 || next.length > 128) {
    return "Новый пароль должен содержать от 8 до 128 символов.";
  }
  if (next !== confirmation) return "Новые пароли не совпадают.";
  if (next === current) return "Новый пароль должен отличаться от текущего.";

  const pool = getMetaPool();
  const result = await pool.query<{ password_hash: string }>(
    "SELECT password_hash FROM users WHERE id = $1",
    [user.id],
  );

  const savedHash = result.rows[0]?.password_hash;
  if (!savedHash || !(await verifyPassword(current, savedHash))) {
    return "Текущий пароль введён неверно.";
  }

  const newHash = await hashPassword(next);

  const changed = await pool.query<{ id: string }>(
    `WITH updated_user AS (
       UPDATE users
       SET password_hash = $1
       WHERE id = $2 AND password_hash = $3
       RETURNING id
     ), revoked_sessions AS (
       DELETE FROM auth_sessions
       WHERE user_id IN (SELECT id FROM updated_user)
     )
     SELECT id FROM updated_user`,
    [newHash, user.id, savedHash],
  );

  if (changed.rows.length === 0) {
    return "Пароль уже изменился. Войдите снова и повторите попытку.";
  }

  return logoutAction();
}