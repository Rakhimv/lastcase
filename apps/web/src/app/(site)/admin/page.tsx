import type { Metadata } from "next";
import Link from "next/link";
import { CaretRight } from "@phosphor-icons/react/dist/ssr";
import { AdminShell } from "@/components/admin/admin-shell";
import { countCases, listCases } from "@/lib/admin";
import { requireAdmin } from "@/lib/require-admin";

export const metadata: Metadata = { title: "Дела — админка LastCase" };

export default function AdminCasesPage({ searchParams }: PageProps<"/admin">) {
  return (
    <AdminShell current="cases">
      <Cases searchParams={searchParams} />
    </AdminShell>
  );
}

async function Cases({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  await requireAdmin();
  const status = (await searchParams).status === "published" ? "published" : "review";
  const [cases, counts] = await Promise.all([listCases(status), countCases()]);
  const filter = (id: typeof status, href: string, label: string) => (
    <Link
      href={href}
      aria-current={status === id ? "page" : undefined}
      className={`rounded-full px-4 py-2 text-[15px] font-semibold ${status === id ? "bg-[#f4ead8] text-black" : "bg-white/10 hover:bg-white/15"}`}
    >
      {label} {counts[id]}
    </Link>
  );

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {filter("review", "/admin", "На проверке")}
        {filter("published", "/admin?status=published", "Опубликованные")}
      </div>
      {cases.length ? (
        <ul className="panel mt-5 divide-y divide-paper-line">
          {cases.map((item) => (
            <li key={item.id}>
              <Link href={`/admin/cases/${item.id}`} className="flex items-center gap-4 p-4 hover:bg-white/5 sm:px-5">
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-[17px] font-bold">{item.title}</span>
                  <span className="mt-1 line-clamp-1 text-[15px] text-ink-soft">{item.brief}</span>
                  <span className="mt-1 block break-all text-sm text-ink-soft">
                    {item.author}{item.authorBlocked && " (заблокирован)"}, этапов: {item.stages}, {item.updatedAt}
                  </span>
                </span>
                <CaretRight size={18} weight="bold" className="shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8 text-[#f4ead8]/70">
          {status === "review" ? "Проверять нечего. Здесь появятся дела, которые авторы отправят на публикацию." : "Авторы ещё ничего не опубликовали."}
        </p>
      )}
    </>
  );
}
