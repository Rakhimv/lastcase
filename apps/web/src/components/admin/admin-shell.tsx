import Link from "next/link";
import { Suspense, type ReactNode } from "react";

/** Шапка админки с разделами */
export function AdminShell({ current, children }: { current: "cases" | "users" | "db"; children: ReactNode }) {
  const tab = (id: typeof current, href: string, label: string) => (
    <Link
      href={href}
      aria-current={current === id ? "page" : undefined}
      className={`border-b-2 pb-2 font-semibold ${current === id ? "border-red text-white" : "border-transparent text-[#f4ead8]/70 hover:text-white"}`}
    >
      {label}
    </Link>
  );
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-7 sm:px-6 sm:pt-9">
      <h1 className="text-[32px] font-bold leading-tight sm:text-[40px]">Админка</h1>
      <nav aria-label="Разделы админки" className="mt-5 flex gap-7 border-b border-white/10 text-[16px]">
        {tab("cases", "/admin", "Дела")}
        {tab("users", "/admin/users", "Пользователи")}
        {tab("db", "/admin/db", "База данных")}
      </nav>
      <div className="mt-6">
        <Suspense fallback={<p role="status" className="text-[#f4ead8]/60">Загружаем…</p>}>{children}</Suspense>
      </div>
    </div>
  );
}
