"use client";

import Link from "next/link";
import { useActionState } from "react";

type AccountFormProps = {
  mode: "login" | "register";
  action: (previousMessage: string, formData: FormData) => Promise<string>;
};

const inputClass =
  "min-h-12 w-full rounded-md border border-ink-soft/50 bg-white/65 px-3 " +
  "text-base text-ink outline-none focus:border-red-deep " +
  "focus:ring-2 focus:ring-red-deep/30";

export function AccountForm({ mode, action }: AccountFormProps) {
  const [message, formAction, pending] = useActionState(action, "");
  const registering = mode === "register";

  return (
    <>
      <form action={formAction} className="grid gap-5">
        <label className="grid gap-2">
          <span className="text-sm font-bold">Электронная почта</span>
          <input
            className={inputClass}
            name="email"
            type="email"
            autoComplete={registering ? "email" : "username"}
            maxLength={254}
            required
          />
        </label>

        <label className="grid gap-2">
          <span className="text-sm font-bold">Пароль</span>
          <input
            className={inputClass}
            name="password"
            type="password"
            autoComplete={registering ? "new-password" : "current-password"}
            minLength={registering ? 8 : undefined}
            maxLength={128}
            aria-describedby={registering ? "password-hint" : undefined}
            required
          />
          {registering && (
            <span id="password-hint" className="text-sm text-ink-soft">
              От 8 до 128 символов
            </span>
          )}
        </label>

        <button
          type="submit"
          className="btn min-h-12 w-full justify-center disabled:opacity-60"
          disabled={pending}
        >
          {pending
            ? "Отправляем…"
            : registering
              ? "Создать аккаунт"
              : "Войти"}
        </button>

        <p role="status" className="text-sm font-medium empty:hidden">
          {message}
        </p>
      </form>

      <div className="mt-6 flex flex-wrap items-baseline gap-x-2 gap-y-1 border-t border-paper-line pt-5 text-sm">
        <span className="text-ink-soft">
          {registering ? "Уже есть аккаунт?" : "Впервые в LastCase?"}
        </span>
        <Link
          href={registering ? "/login" : "/register"}
          className="font-bold text-red-deep underline underline-offset-4"
        >
          {registering ? "Войти" : "Создать аккаунт"}
        </Link>
      </div>
    </>
  );
}