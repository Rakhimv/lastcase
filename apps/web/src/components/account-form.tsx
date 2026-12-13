"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import type { AuthFormState } from "@/lib/auth-form";

type AccountFormProps = {
  mode: "login" | "register";
  /** Куда вернуть после входа */
  next: string;
  action: (previous: AuthFormState, form: FormData) => Promise<AuthFormState>;
};

// Карточка светлая, а .field рассчитан на тёмную студию
const inputClass =
  "field min-h-12 border-ink-soft/50 bg-white/65 text-base aria-invalid:border-red-deep aria-invalid:bg-red/5";

export function AccountForm({ mode, action, next }: AccountFormProps) {
  const [state, formAction, pending] = useActionState(action, { error: "", email: "" });
  // Поля управляемые: React очищает обычные поля после каждой отправки
  const [email, setEmail] = useState(state.email);
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const registering = mode === "register";
  const invalid = (field: AuthFormState["field"]) => !pending && state.field === field;

  return (
    <>
      <form action={formAction} noValidate className="grid gap-5">
        <input type="hidden" name="next" value={next} />
        {state.error && !pending && (
          <p id="auth-error" role="alert" className="rounded-lg border border-red-deep/40 bg-red/10 px-4 py-3 text-[15px] font-semibold text-red-deep">
            {state.error}
          </p>
        )}

        <label className="grid gap-2">
          <span className="text-sm font-bold">Почта</span>
          <input
            className={inputClass}
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete={registering ? "email" : "username"}
            maxLength={254}
            aria-invalid={invalid("email")}
            aria-describedby={invalid("email") ? "auth-error" : undefined}
          />
        </label>

        <div className="grid gap-2">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <label htmlFor="password" className="font-bold">Пароль</label>
            <button
              type="button"
              onClick={() => setVisible(!visible)}
              className="text-ink-soft underline underline-offset-4 hover:text-ink"
            >
              {visible ? "Скрыть пароль" : "Показать пароль"}
            </button>
          </div>
          <input
            id="password"
            className={inputClass}
            name="password"
            type={visible ? "text" : "password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={registering ? "new-password" : "current-password"}
            maxLength={128}
            aria-invalid={invalid("password")}
            aria-describedby={invalid("password") ? "auth-error" : registering ? "password-hint" : undefined}
          />
          {registering && (
            <span id="password-hint" className="text-sm text-ink-soft">
              Не короче 8 символов
            </span>
          )}
        </div>

        <button type="submit" className="btn min-h-12 w-full" disabled={pending}>
          {pending
            ? registering ? "Создаём аккаунт…" : "Входим…"
            : registering ? "Создать аккаунт" : "Войти"}
        </button>
      </form>

      <div className="mt-6 flex flex-wrap items-baseline gap-x-2 gap-y-1 border-t border-paper-line pt-5 text-sm">
        <span className="text-ink-soft">
          {registering ? "Уже есть аккаунт?" : "Впервые в LastCase?"}
        </span>
        <Link
          href={{ pathname: registering ? "/login" : "/register", query: next === "/profile" ? {} : { next } }}
          className="font-bold text-red-deep underline underline-offset-4"
        >
          {registering ? "Войти" : "Создать аккаунт"}
        </Link>
      </div>
    </>
  );
}
