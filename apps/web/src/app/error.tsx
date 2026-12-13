"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AccountCard } from "@/components/account-card";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <AccountCard title="Что-то сломалось">
      <p>Страница не открылась из-за ошибки на нашей стороне. Попробуйте ещё раз.</p>
      <button type="button" onClick={() => retry()} className="btn mt-6 min-h-12 w-full">Попробовать ещё раз</button>
      <p className="mt-5 text-center">
        <Link href="/cases" className="font-bold text-red-deep underline underline-offset-4">Ко всем делам</Link>
      </p>
    </AccountCard>
  );
}
