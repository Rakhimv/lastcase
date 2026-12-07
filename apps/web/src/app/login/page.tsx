"use client";

import { useActionState } from "react";
import { loginAction } from "./actions";

export default function LoginPage() {
  const [message, formAction, pending] = useActionState(loginAction, "");

  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="mb-6 text-3xl font-bold">Вход</h1>

      <form action={formAction} className="grid gap-4">
        <label className="grid gap-1">
          Электронная почта
          <input
            className="rounded border px-3 py-2"
            type="email"
            name="email"
            autoComplete="username"
            maxLength={254}
            required
          />
        </label>

        <label className="grid gap-1">
          Пароль
          <input
            className="rounded border px-3 py-2"
            type="password"
            name="password"
            autoComplete="current-password"
            maxLength={128}
            required
          />
        </label>

        <button
          type="submit"
          disabled={pending}
          className="rounded bg-black px-4 py-2 text-white disabled:opacity-50"
        >
          {pending ? "Проверяем…" : "Войти"}
        </button>

        <p role="status">{message}</p>
      </form>
    </main>
  );
}