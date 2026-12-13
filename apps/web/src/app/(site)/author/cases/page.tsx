import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { CaseList } from "@/components/studio/case-list";
import { McpPanel } from "@/components/studio/mcp-panel";
import { listTokens } from "@/lib/api-tokens";
import { getCurrentUser } from "@/lib/auth-session";
import { listOwnCases } from "@/lib/case-drafts";

export const metadata: Metadata = { title: "Мастерская — LastCase" };

export default function WorkshopPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-7 sm:px-6 sm:pt-9">
      <h1 className="text-[32px] font-bold leading-tight sm:text-[40px]">Мастерская</h1>
      <p className="mt-2 text-[#f4ead8]/75">Здесь вы собираете свои дела — сами или вместе с ИИ.</p>
      <Suspense fallback={<p role="status" className="mt-10 text-[#f4ead8]/60">Загружаем дела…</p>}>
        <Workshop />
      </Suspense>
    </div>
  );
}

async function Workshop() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/author/cases");
  if (user.role !== "author" && user.role !== "admin") notFound();
  const [cases, tokens] = await Promise.all([listOwnCases(user.id), listTokens(user.id)]);
  return (
    <>
      <CaseList cases={cases} />
      <McpPanel tokens={tokens} />
    </>
  );
}
