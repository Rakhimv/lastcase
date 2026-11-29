import { notFound } from "next/navigation";
import { toPublicCase } from "@lastcase/shared";
import { CaseScreen } from "@/components/game/case-screen";
import { getMockCase, mockCases } from "@/lib/mock-cases";

export function generateStaticParams() {
  return mockCases.map((c) => ({ slug: c.slug }));
}

// TODO: прогресс брать из сессии игрока
const MOCK_SOLVED = 1;

export default async function CasePage(props: PageProps<"/case/[slug]">) {
  const { slug } = await props.params;
  const c = getMockCase(slug);
  if (!c) notFound();

  // на клиент уходят только публичные поля + улики уже решённых этапов
  const found = c.stages.slice(0, MOCK_SOLVED).map((s) => s.evidence);

  return <CaseScreen data={toPublicCase(c)} found={found} score={450} />;
}
