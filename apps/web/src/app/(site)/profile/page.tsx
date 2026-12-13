import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { CaretRight, PencilRuler, ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import { ProfileDesk } from "@/components/site/profile-desk";
import { countCases } from "@/lib/admin";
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

  const review = user.role === "admin" ? (await countCases()).review : 0;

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
        <DeskLink href="/author/cases" icon={<PencilRuler size={34} />} title="Мастерская" note="Ваши дела, черновики и подключение ИИ" />
      )}
      {user.role === "admin" && (
        <DeskLink href="/admin" icon={<ShieldCheck size={34} />} title="Админка" note={review ? `Ждут проверки: ${review}` : "Пользователи и проверка дел"} />
      )}
    </ProfileDesk>
  );
}

function DeskLink({ href, icon, title, note }: { href: string; icon: ReactNode; title: string; note: string }) {
  return (
    <Link href={href} className="panel lift flex items-center gap-4 p-5">
      <span className="shrink-0 text-red">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-bold">{title}</span>
        <span className="block text-[15px] text-ink-soft">{note}</span>
      </span>
      <CaretRight size={20} weight="bold" className="shrink-0" />
    </Link>
  );
}
