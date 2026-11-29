import { Suspense } from "react";
import { notFound } from "next/navigation";
import { toPublicCase } from "@lastcase/shared";
import { CaseScreen } from "@/components/game/case-screen";
import { getMockCase, mockCases } from "@/lib/mock-cases";

export function generateStaticParams() {
  return mockCases.map((c) => ({ slug: c.slug }));
}

async function CaseLoader({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = getMockCase(slug);
  if (!c) notFound();
  // на клиент уходят только публичные поля: ответы, эталоны, подсказки и улики остаются на сервере
  return <CaseScreen data={toPublicCase(c)} />;
}

export default function CasePage(props: PageProps<"/case/[slug]">) {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center font-hand text-3xl text-[#f4ead8]/70">Открываем дело…</div>}>
      <CaseLoader params={props.params} />
    </Suspense>
  );
}
