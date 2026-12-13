"use server";

import { redirect } from "next/navigation";
import { safeNext, SERVER_ERROR, type AuthFormState } from "@/lib/auth-form";
import { createAuthSession } from "@/lib/auth-session";
import { getMetaPool } from "@/lib/meta-db";
import { verifyPassword } from "@/lib/password";
import { clientIp, returnAttempt, takeAttempt, tooMany } from "@/lib/rate-limit";

export async function loginAction(_previous: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");

  if (!email) return { error: "Введите почту.", field: "email", email };
  if (!password) return { error: "Введите пароль.", field: "password", email };

  // На почту — строго, на IP — с запасом: целая аудитория может сидеть за одним адресом
  const ip = await clientIp();
  const limits = [
    { key: `login:${ip}:${email.slice(0, 254)}`, max: 5 },
    { key: `login:${ip}`, max: 50 },
  ];
  for (const { key, max } of limits) {
    const wait = takeAttempt(key, max, 10);
    if (wait) return { error: tooMany(wait), email };
  }

  try {
    const result = await getMetaPool().query<{ id: string; password_hash: string; blocked: boolean }>(
      "SELECT id, password_hash, blocked_at IS NOT NULL AS blocked FROM users WHERE lower(email) = $1",
      [email],
    );
    const user = result.rows[0];
    // Регистрация и так сообщает, занята ли почта, поэтому здесь это не секрет
    if (!user) return { error: "Аккаунта с такой почтой нет. Проверьте адрес или зарегистрируйтесь.", field: "email", email };
    if (password.length > 128 || !(await verifyPassword(password, user.password_hash))) {
      return { error: "Неверный пароль.", field: "password", email };
    }
    if (user.blocked) return { error: "Аккаунт заблокирован администратором.", email };
    limits.forEach(({ key }) => returnAttempt(key));
    await createAuthSession(user.id);
  } catch (error) {
    console.error(error);
    return { error: SERVER_ERROR, email };
  }
  redirect(safeNext(form.get("next")));
}
