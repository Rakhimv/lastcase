import type { Metadata } from "next";
import Link from "next/link";
import { AccountCard } from "@/components/account-card";

export const metadata: Metadata = { title: "Страница не найдена — LastCase" };

export default function NotFound() {
  return (
    <AccountCard title="Следов не найдено">
      <p>Такой страницы нет, или дело сняли с публикации.</p>
      <Link href="/cases" className="btn mt-6 min-h-12 w-full">Ко всем делам</Link>
    </AccountCard>
  );
}
