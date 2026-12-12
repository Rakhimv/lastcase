import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountCard } from "@/components/account-card";
import { getCurrentUser } from "@/lib/auth-session";
import { logoutAction } from "./actions";
import { ChangePasswordForm } from "./change-password-form";

async function ProfileDetails() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const canCreateCases = user.role === "author" || user.role === "admin";

  return (
    <>
      <dl className="border-y border-paper-line py-5">
        <dt className="mb-1 text-sm text-ink-soft">Электронная почта</dt>
        <dd className="break-all text-lg font-bold">{user.email}</dd>
      </dl>

      {canCreateCases && (
        <section className="border-b border-paper-line py-5">
          <h2 className="text-xl font-bold">Мастерская</h2>
          <p className="mt-1 text-sm text-ink-soft">Ваши дела, черновики и подключение ИИ.</p>
          <Link href="/author/cases" className="btn mt-4 min-h-11 w-full justify-center">Открыть мастерскую</Link>
        </section>
      )}

      <ChangePasswordForm />

      <Link
        href="/cases"
        className="btn mt-7 min-h-12 w-full justify-center"
      >
        Перейти к делам
      </Link>

      <form action={logoutAction} className="mt-4 text-center">
        <button
          type="submit"
          className="min-h-11 px-3 text-sm font-medium text-ink-soft underline
                     underline-offset-4 hover:text-red-deep focus-visible:text-red-deep"
        >
          Выйти из аккаунта
        </button>
      </form>
    </>
  );
}

export default function ProfilePage() {
  return (
    <AccountCard title="Мой профиль">
      <Suspense fallback={<p role="status">Загружаем профиль…</p>}>
        <ProfileDetails />
      </Suspense>
    </AccountCard>
  );
}
