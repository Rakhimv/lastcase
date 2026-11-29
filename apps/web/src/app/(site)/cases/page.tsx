import Image from "next/image";
import Link from "next/link";
import { Clock, Lock } from "@phosphor-icons/react/dist/ssr";
import { Pushpin } from "@/components/decor";
import { Difficulty } from "@/components/difficulty";
import { mockCases } from "@/lib/mock-cases";

const SOON = ["Пирс 17", "Ночь в отеле «Мерсер»"];

export default function CasesPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="font-display text-4xl font-black text-white">Дела</h1>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {mockCases.map((c, i) => (
          <Link
            key={c.slug}
            href={`/case/${c.slug}`}
            className="paper group relative block p-4 transition hover:-translate-y-1"
            style={{ rotate: `${i % 2 ? 1 : -1}deg` }}
          >
            <Pushpin className="-top-5 left-1/2 z-10 w-12 -translate-x-1/2" />
            {c.coverImage && (
              <div className="relative aspect-[16/9] overflow-hidden rounded-sm">
                <Image src={c.coverImage} alt="" fill sizes="360px" className="object-cover sepia-[.25]" />
              </div>
            )}
            <div className="mt-3 flex items-center justify-between">
              <span className="font-display text-sm font-extrabold text-red">Дело №{c.caseNumber}</span>
              <Difficulty level={c.difficulty} />
            </div>
            <h2 className="mt-1 font-display text-2xl font-black group-hover:text-red">{c.title}</h2>
            <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{c.brief}</p>
            <div className="mt-3 flex items-center gap-3 text-xs text-ink-soft">
              <span className="font-mono">{c.topics.join(" · ")}</span>
              <span className="flex items-center gap-1">
                <Clock size={13} /> ~{c.estimatedMinutes} мин
              </span>
            </div>
          </Link>
        ))}
        {SOON.map((t) => (
          <div key={t} className="paper relative grid min-h-64 place-items-center p-4 opacity-70">
            <div className="text-center">
              <Lock size={36} weight="fill" className="mx-auto text-ink/70" />
              <div className="mt-2 font-display text-xl font-black">{t}</div>
              <div className="text-sm text-ink-soft">Скоро</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
