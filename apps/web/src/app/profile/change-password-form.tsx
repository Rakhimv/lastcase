"use client";

import { useActionState } from "react";
import { changePasswordAction } from "./actions";

const inputClass =
    "min-h-11 w-full rounded-md border border-ink-soft/50 bg-white/65 px-3 " +
    "text-base text-ink focus:border-red-deep focus:outline-red-deep";

export function ChangePasswordForm() {
    const [message, action, pending] = useActionState(changePasswordAction, "");

    return (
        <details className="mt-6 border-b border-paper-line pb-5">
            <summary className="cursor-pointer py-2 font-bold text-ink">
                Сменить пароль
            </summary>

            <form action={action} className="mt-4 grid gap-4">
                <label className="grid gap-1 text-sm font-semibold">
                    Текущий пароль
                    <input
                        className={inputClass}
                        type="password"
                        name="currentPassword"
                        autoComplete="current-password"
                        maxLength={128}
                        required
                    />
                </label>

                <label className="grid gap-1 text-sm font-semibold">
                    Новый пароль (от 8 до 128 символов)
                    <input
                        className={inputClass}
                        type="password"
                        name="newPassword"
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={128}
                        required
                    />
                </label>

                <label className="grid gap-1 text-sm font-semibold">
                    Повторите новый пароль
                    <input
                        className={inputClass}
                        type="password"
                        name="confirmation"
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={128}
                        required
                    />
                </label>

                <p className="text-sm text-ink-soft">
                    После смены пароля потребуется снова войти на всех устройствах.
                </p>

                <button type="submit" className="btn min-h-11" disabled={pending}>
                    {pending ? "Сохраняем…" : "Сохранить новый пароль"}
                </button>

                <p role="status" className="text-sm font-semibold text-red-deep empty:hidden">
                    {message}
                </p>
            </form>
        </details>
    );
}