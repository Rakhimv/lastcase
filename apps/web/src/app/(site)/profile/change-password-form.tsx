"use client";

import { useActionState, useState } from "react";
import { Modal } from "@/components/ui";
import { changePasswordAction } from "./actions";

const FIELDS = [
  { name: "currentPassword", label: "Текущий пароль", autoComplete: "current-password" },
  { name: "newPassword", label: "Новый пароль, не короче 8 символов", autoComplete: "new-password" },
  { name: "confirmation", label: "Новый пароль ещё раз", autoComplete: "new-password" },
];

export function ChangePassword() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-11 font-semibold text-[#f4ead8]/75 underline-offset-4 hover:text-white hover:underline"
      >
        Сменить пароль
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Сменить пароль" width="max-w-md">
        <PasswordForm />
      </Modal>
    </>
  );
}

function PasswordForm() {
  const [message, action, pending] = useActionState(changePasswordAction, "");
  // Поля управляемые: React очищает обычные поля после каждой отправки
  const [values, setValues] = useState<Record<string, string>>({});

  return (
    <form action={action} noValidate className="grid gap-4">
      {message && !pending && (
        <p role="alert" className="rounded-lg border border-red/60 bg-red/15 px-4 py-3 text-[15px] font-semibold">
          {message}
        </p>
      )}
      {FIELDS.map((field) => (
        <label key={field.name} className="grid gap-1.5 text-sm font-semibold">
          {field.label}
          <input
            className="field"
            type="password"
            name={field.name}
            autoComplete={field.autoComplete}
            maxLength={128}
            value={values[field.name] ?? ""}
            onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}
          />
        </label>
      ))}
      <p className="text-sm text-ink-soft">После смены нужно будет заново войти на всех устройствах.</p>
      <button type="submit" className="btn min-h-11" disabled={pending}>
        {pending ? "Сохраняем…" : "Сменить пароль"}
      </button>
    </form>
  );
}
