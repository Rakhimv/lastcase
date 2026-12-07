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

  return (
    <>
      <dl className="border-y border-paper-line py-5">
        <dt className="mb-1 text-sm text-ink-soft">Электронная почта</dt>
        <dd className="break-all text-lg font-bold">{user.email}</dd>
      </dl>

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