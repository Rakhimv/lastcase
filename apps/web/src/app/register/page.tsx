"use client";

import { useActionState } from "react";
import { registerAction } from "./actions";

export default function RegisterPage() {
  const [message, formAction, pending] = useActionState(registerAction, "");

  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="mb-6 text-3xl font-bold">Регистрация</h1>

      <form action={formAction} className="grid gap-4">
        <label className="grid gap-1">
          Электронная почта
          <input
            className="rounded border px-3 py-2"
            type="email"
            name="email"
            autoComplete="email"
            maxLength={254}
            required
          />
        </label>

        <label className="grid gap-1">
          Пароль (от 15 до 128 символов)
          <input
            className="rounded border px-3 py-2"
            type="password"
            name="password"
            autoComplete="new-password"
            minLength={15}
            maxLength={128}
            required
          />
        </label>

        <button
          className="rounded bg-black px-4 py-2 text-white disabled:opacity-50"
          type="submit"
          disabled={pending}
        >
          {pending ? "Создаём аккаунт…" : "Создать аккаунт"}
        </button>

        <p role="status">{message}</p>
      </form>
    </main>
  );
}