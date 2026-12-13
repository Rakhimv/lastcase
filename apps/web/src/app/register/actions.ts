"use server";

import { redirect } from "next/navigation";
import { SERVER_ERROR, type AuthFormState } from "@/lib/auth-form";
import { createAuthSession } from "@/lib/auth-session";
import { registerUser } from "@/lib/register-user";

export async function registerAction(_previous: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");

  try {
    const result = await registerUser(email, password);
    if (!result.ok) return { error: result.message, field: result.field, email };
    await createAuthSession(result.userId);
  } catch (error) {
    console.error(error);
    return { error: SERVER_ERROR, email };
  }
  redirect("/profile");
}
