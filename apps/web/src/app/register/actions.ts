"use server";

import { redirect } from "next/navigation";
import { safeNext, SERVER_ERROR, type AuthFormState } from "@/lib/auth-form";
import { createAuthSession } from "@/lib/auth-session";
import { clientIp, takeAttempt, tooMany } from "@/lib/rate-limit";
import { registerUser } from "@/lib/register-user";

export async function registerAction(_previous: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");

  const wait = takeAttempt(`register:${await clientIp()}`, 60, 60);
  if (wait) return { error: tooMany(wait), email };

  try {
    const result = await registerUser(email, password);
    if (!result.ok) return { error: result.message, field: result.field, email };
    await createAuthSession(result.userId);
  } catch (error) {
    console.error(error);
    return { error: SERVER_ERROR, email };
  }
  redirect(safeNext(form.get("next")));
}
