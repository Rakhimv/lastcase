import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountCard } from "@/components/account-card";
import { getCurrentUser } from "@/lib/auth-session";
import { logoutAction } from "./actions";
import { ChangePasswordForm } from "./change-password-form";
import { getMetaPool } from "@/lib/meta-db";
import { DeleteDraft } from "../author/cases/delete-draft";
import { ReturnToDraft } from "./return-to-draft";

async function ProfileDetails() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const canCreateCases = user.role === "author" || user.role === "admin";

  const ownCases = canCreateCases
    ? (
      await getMetaPool().query<{ id: string; title: string; status: "draft" | "published" }>(
        `SELECT id, title, status
         FROM cases
         WHERE author_id = $1 AND status IN ('draft', 'published')
         ORDER BY created_at DESC, id`,
        [user.id],
      )
    ).rows
    : [];
  const drafts = ownCases.filter(item => item.status === "draft");
  const published = ownCases.filter(item => item.status === "published");

  return (
    <>
      <dl className="border-y border-paper-line py-5">
        <dt className="mb-1 text-sm text-ink-soft">Электронная почта</dt>
        <dd className="break-all text-lg font-bold">{user.email}</dd>
      </dl>

      {canCreateCases && (
        <section className="border-b border-paper-line py-5">
          <h2 className="text-xl font-bold">Мои черновики</h2>

          {drafts.length === 0 ? (
            <p className="mt-3 text-sm text-ink-soft">
              У вас пока нет черновиков.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {drafts.map((draft) => (
                <li key={draft.id} className="flex flex-wrap items-center justify-between gap-x-3">
                  <Link
                    href={`/author/cases/${draft.id}`}
                    className="break-words font-semibold underline underline-offset-4 hover:text-red-deep"
                  >
                    {draft.title}
                  </Link>
                  <DeleteDraft id={draft.id} title={draft.title} />
                </li>
              ))}
            </ul>
          )}

          <Link
            href="/author/cases/new"
            className="btn mt-4 min-h-11 w-full justify-center"
          >
            Создать дело
          </Link>
        </section>
      )}

      {canCreateCases && (
        <section className="border-b border-paper-line py-5">
          <h2 className="text-xl font-bold">Мои опубликованные дела</h2>
          {published.length === 0 ? (
            <p className="mt-3 text-sm text-ink-soft">Вы пока не опубликовали ни одного дела.</p>
          ) : (
            <ul className="mt-3 grid gap-3">
              {published.map(item => (
                <li key={item.id}>
                  <Link href={`/case/${item.id}`} className="break-words font-semibold underline underline-offset-4 hover:text-red-deep">
                    {item.title}
                  </Link>
                  <ReturnToDraft id={item.id} title={item.title} />
                </li>
              ))}
            </ul>
          )}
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
