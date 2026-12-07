"use server";

import { registerUser } from "@/lib/register-user";

export async function registerAction(
  _previousMessage: string,
  formData: FormData,
): Promise<string> {
  const email = formData.get("email");
  const password = formData.get("password");

  if (typeof email !== "string" || typeof password !== "string") {
    return "Заполните email и пароль.";
  }

  const result = await registerUser(email, password);

  if (!result.ok) return result.message;

  return "Аккаунт создан.";
}