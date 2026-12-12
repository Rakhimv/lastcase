import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CaretRight, PencilRuler } from "@phosphor-icons/react/dist/ssr";
import { ProfileDesk } from "@/components/site/profile-desk";
import { getCurrentUser } from "@/lib/auth-session";
import { getCases, toCaseCard } from "@/lib/cases";
import { getPublishedCards } from "@/lib/published-cases";
import { logoutAction } from "./actions";
import { ChangePassword } from "./change-password-form";

export const metadata: Metadata = { title: "Профиль — LastCase" };

export default function ProfilePage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-9 sm:px-6 sm:pt-12">
      <Suspense fallback={<p role="status">Загружаем профиль…</p>}>
        <Profile />
      </Suspense>
    </div>
  );
}

async function Profile() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const published = await getPublishedCards().catch((error) => {
    console.error("Не удалось загрузить опубликованные дела", error);
    return [];
  });

  return (
    <ProfileDesk
      email={user.email}
      badge={user.id.slice(0, 8).toUpperCase()}
      since={user.created_at.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Moscow" })}
      cases={[...published, ...getCases().map(toCaseCard)]}
      account={
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-sm">
          <ChangePassword />
          <form action={logoutAction}>
            <button type="submit" className="min-h-11 font-semibold text-[#f4ead8]/75 underline-offset-4 hover:text-white hover:underline">
              Выйти из аккаунта
            </button>
          </form>
        </div>
      }
    >
      {user.role !== "player" && (
        <Link href="/author/cases" className="panel lift group flex items-center gap-4 p-5">
          <PencilRuler size={34} className="shrink-0 text-red" />
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-bold">Мастерская</span>
            <span className="block text-[15px] text-ink-soft">Ваши дела, черновики и подключение ИИ</span>
          </span>
          <CaretRight size={20} weight="bold" className="shrink-0" />
        </Link>
      )}
    </ProfileDesk>
  );
}
