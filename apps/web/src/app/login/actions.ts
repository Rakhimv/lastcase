"use server";

import { redirect } from "next/navigation";
import { SERVER_ERROR, type AuthFormState } from "@/lib/auth-form";
import { createAuthSession } from "@/lib/auth-session";
import { getMetaPool } from "@/lib/meta-db";
import { verifyPassword } from "@/lib/password";

export async function loginAction(_previous: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");

  if (!email) return { error: "Введите почту.", field: "email", email };
  if (!password) return { error: "Введите пароль.", field: "password", email };

  try {
    const result = await getMetaPool().query<{ id: string; password_hash: string }>(
      "SELECT id, password_hash FROM users WHERE lower(email) = $1",
      [email],
    );
    const user = result.rows[0];
    // Регистрация и так сообщает, занята ли почта, поэтому здесь это не секрет
    if (!user) return { error: "Аккаунта с такой почтой нет. Проверьте адрес или зарегистрируйтесь.", field: "email", email };
    if (password.length > 128 || !(await verifyPassword(password, user.password_hash))) {
      return { error: "Неверный пароль.", field: "password", email };
    }
    await createAuthSession(user.id);
  } catch (error) {
    console.error(error);
    return { error: SERVER_ERROR, email };
  }
  redirect("/profile");
}
