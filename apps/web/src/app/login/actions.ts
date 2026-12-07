"use server";

import { getMetaPool } from "@/lib/meta-db";
import { verifyPassword } from "@/lib/password";
import { createAuthSession } from "@/lib/auth-session";
import { redirect } from "next/navigation";

export async function loginAction(
    _previousMessage: string,
    formData: FormData,
): Promise<string> {
    const email = formData.get("email");
    const password = formData.get("password");
    const invalid = "Неверный email или пароль.";

    if (typeof email !== "string" || typeof password !== "string") {
        return invalid;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || normalizedEmail.length > 254 ||
        !password || password.length > 128) {
        return invalid;
    }

    const result = await getMetaPool().query<{
        id: string;
        password_hash: string;
    }>(
        `SELECT id, password_hash
         FROM users
         WHERE lower(email) = $1`,
        [normalizedEmail],
    );

    const user = result.rows[0];
    if (!user || !(await verifyPassword(password, user.password_hash))) {
        return invalid;
    }

    await createAuthSession(user.id);
    redirect("/profile");
}