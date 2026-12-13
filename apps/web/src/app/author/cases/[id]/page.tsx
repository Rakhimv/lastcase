import type { Metadata } from "next";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Studio } from "@/components/studio/studio";
import { getCurrentUser } from "@/lib/auth-session";
import { getDraft, listDatasets } from "@/lib/case-drafts";

export const metadata: Metadata = { title: "Студия — LastCase" };

type Params = { params: Promise<{ id: string }> };

export default function AuthorCasePage({ params }: Params) {
  return (
    <div className="relative isolate">
      <div className="fixed inset-0 -z-10">
        <Image src="/assets/bg-wall.webp" alt="" fill sizes="100vw" className="object-cover brightness-[.28] saturate-[.7]" />
      </div>
      <Suspense fallback={<p role="status" className="grid min-h-dvh place-items-center text-[#f4ead8]/70">Открываем черновик…</p>}>
        <StudioLoader params={params} />
      </Suspense>
    </div>
  );
}

async function StudioLoader({ params }: Params) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/author/cases");
  if (user.role !== "author" && user.role !== "admin") notFound();
  const draft = await getDraft(user.id, (await params).id);
  if (!draft) notFound();
  return <Studio key={draft.id} initial={draft} datasets={listDatasets()} instant={user.role === "admin"} />;
}
