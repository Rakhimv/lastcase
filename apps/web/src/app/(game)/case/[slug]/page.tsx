import { notFound } from "next/navigation";
import { toPublicCase } from "@lastcase/shared";
import { CaseScreen } from "@/components/game/case-screen";
import { getMockCase, mockCases } from "@/lib/mock-cases";

export function generateStaticParams() {
  return mockCases.map((c) => ({ slug: c.slug }));
}

export default async function CasePage(props: PageProps<"/case/[slug]">) {
  const { slug } = await props.params;
  const c = getMockCase(slug);
  if (!c) notFound();

  // на клиент уходят только публичные поля: ответы, эталоны, подсказки и улики остаются на сервере
  return <CaseScreen data={toPublicCase(c)} />;
}
