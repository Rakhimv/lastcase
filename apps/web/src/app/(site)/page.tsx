import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CaretRight, Code, Crosshair, Database, Feather, FolderSimple, PencilLine, Play, ShareNetwork } from "@phosphor-icons/react/dist/ssr";
import { Paperclip, Pushpin, Scribble } from "@/components/decor";
import { QueryDemo } from "@/components/site/query-demo";
import { TornTitle } from "@/components/site/torn-title";
import { getCase, getCases } from "@/lib/cases";
import { SOON_CASES } from "@/lib/soon-cases";

const STEPS = [
  { icon: FolderSimple, title: "Изучите дело", text: "Прочитайте бриф и посмотрите, какие таблицы есть в базе." },
  { icon: Code, title: "Напишите SQL-запрос", text: "Фильтруйте, соединяйте и сверяйте данные, чтобы найти улики." },
  { icon: Crosshair, title: "Раскройте дело", text: "Соберите улики на доске и назовите виновного." },
];

const AUTHOR = [
  { icon: PencilLine, text: "Редактор дел" },
  { icon: Database, text: "Настоящий PostgreSQL" },
  { icon: ShareNetwork, text: "Публикация для игроков" },
];

export default function Home() {
  const cases = getCases();
  // новичка ведём в самое лёгкое дело
  const easiest = [...cases].sort((a, b) => a.difficulty - b.difficulty)[0];
  const start = easiest ? `/case/${easiest.slug}` : "/cases";
  const cards = [
    ...cases.map((c) => ({ title: c.title, label: `Дело №${c.caseNumber}`, text: c.tagline, image: c.coverImage, href: `/case/${c.slug}` as string | null })),
    ...SOON_CASES.map((s) => ({ title: s.title, label: "Скоро", text: s.tagline, image: s.image as string | undefined, href: null })),
  ].slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl px-6 pb-16">
      {/* первый экран */}
      <section className="relative grid items-center gap-6 pb-14 pt-12 lg:min-h-[520px] lg:grid-cols-[1fr_1fr]">
        <div className="animate-reveal relative z-10 drop-shadow-[0_16px_22px_rgba(0,0,0,.55)]">
          <Pushpin className="-top-5 left-5 z-10 w-16" />
          <div className="paper torn rounded-none px-10 py-12 sm:px-16">
            <p className="text-lg font-bold">Детективная SQL-игра</p>
            <h1 className="font-display text-[56px] font-black italic leading-[1.05] tracking-tight sm:text-[72px]">
              Last<span className="text-red">Case</span>
            </h1>
            <Scribble className="h-4 w-64" />
            <p className="mt-4 max-w-md text-[18px] leading-relaxed">
              Раскрывайте дела запросами к базе данных. Изучайте улики, сверяйте алиби и находите виновных.
            </p>
            <Link href={start} className="btn mt-7 !rounded-xl !px-7 !py-4 !text-[18px]">
              <Play size={20} weight="fill" /> Начать расследование
            </Link>
          </div>
        </div>

        <div aria-hidden className="relative hidden h-[440px] lg:block">
          <Image src="/assets/detective.webp" alt="" width={700} height={935} priority className="absolute -bottom-14 right-0 w-[340px] drop-shadow-[0_0_40px_rgba(255,170,80,.25)] [mask-image:linear-gradient(to_bottom,black_75%,transparent)]" />
          <svg className="absolute inset-0 z-20 h-full w-full overflow-visible">
            <g className="drop-shadow-[1px_3px_2px_rgba(0,0,0,.6)]">
              <path d="M135 28 Q80 120 61 207 M61 207 Q145 262 222 252 M135 28 Q205 130 222 252 M222 252 Q340 250 388 346" fill="none" stroke="#c4161c" strokeWidth="2" />
              {[[135, 28], [61, 207], [222, 252], [388, 346]].map(([x, y]) => (
                <circle key={x} cx={x} cy={y} r="6" fill="#d8231f" />
              ))}
            </g>
          </svg>
          {[
            { src: "/assets/building.webp", cls: "left-6 top-4 w-[220px] -rotate-[4deg] aspect-[3/2]" },
            { src: "/assets/fingerprint.webp", cls: "left-0 top-[195px] w-[122px] -rotate-[3deg] aspect-[4/5]" },
            { src: "/assets/corridor.webp", cls: "left-[128px] top-[240px] w-[180px] rotate-[5deg] aspect-[4/3]" },
          ].map((p) => (
            <div key={p.src} className={`absolute z-10 bg-[#efe8da] p-2 shadow-[5px_10px_20px_rgba(0,0,0,.65)] ${p.cls}`}>
              <Paperclip className="-top-5 right-4 z-10 h-12 w-5 rotate-[20deg]" />
              <div className="relative h-full w-full overflow-hidden">
                <Image src={p.src} alt="" fill sizes="220px" className="object-cover" />
              </div>
            </div>
          ))}
          <Image src="/assets/sticky-sql.webp" alt="" width={420} height={384} className="absolute left-[315px] top-[330px] z-10 w-[165px] drop-shadow-[4px_10px_14px_rgba(0,0,0,.6)]" />
        </div>
      </section>

      {/* как это работает */}
      <section id="how" className="scroll-mt-24">
        <TornTitle pin={false} className="relative z-10 mx-auto">Как это работает</TornTitle>
        <ol className="-mt-5 grid items-stretch gap-4 rounded-2xl border border-[#8a6846]/40 bg-[#3b2718]/75 px-7 pb-7 pt-12 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
          {STEPS.map((s, i) => (
            <li key={s.title} className="contents">
              {i > 0 && <ArrowRight size={28} weight="bold" className="mx-auto hidden self-center text-[#f4ead8] md:block" />}
              <div className="paper flex gap-4 p-5">
                <s.icon size={40} weight={i === 0 ? "fill" : "bold"} className="shrink-0 text-red" />
                <div>
                  <h3 className="font-display text-[17px] font-extrabold">{s.title}</h3>
                  <p className="mt-1 text-[14px] leading-snug">{s.text}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* живой пример */}
      {getCase("last-commit") && (
        <section className="mt-14">
          <TornTitle className="relative z-10">Пример расследования</TornTitle>
          <div className="paper -mt-5 px-7 pb-7 pt-12">
            <QueryDemo slug="last-commit" />
          </div>
        </section>
      )}

      {/* дела */}
      <section className="mt-14">
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-x-4">
          <TornTitle>Дела для расследования</TornTitle>
          <Link href="/cases" className="btn mb-7 mt-2">
            Все дела <ArrowRight size={15} weight="bold" />
          </Link>
        </div>
        <div className="-mt-5 grid gap-5 rounded-2xl border border-[#8a6846]/40 bg-[#3b2718]/75 px-6 pb-6 pt-12 md:grid-cols-3">
          {cards.map((c) => (
            <article key={c.title} className={`paper relative flex flex-col p-4 transition-transform duration-200 ${c.href ? "hover:-translate-y-1" : "grayscale-[.75]"}`}>
              <div className="relative bg-[#fbf8f2] p-1.5 shadow-[2px_5px_10px_rgba(0,0,0,.3)]">
                <Paperclip className="-top-4 right-4 z-10 h-12 w-5 rotate-[24deg]" />
                <div className="relative aspect-[16/8] overflow-hidden">
                  {c.image && <Image src={c.image} alt="" fill sizes="340px" className="object-cover" />}
                </div>
              </div>
              <div className="mt-3 flex gap-3">
                <FolderSimple size={32} weight="fill" className="shrink-0 text-red" />
                <div>
                  <div className="text-[13px] font-bold">{c.label}</div>
                  <h3 className="font-display text-[20px] font-extrabold italic leading-tight">{c.title}</h3>
                  <Scribble className="h-2 w-full" />
                </div>
              </div>
              <p className="mb-4 mt-2 text-[14px] leading-snug">{c.text}</p>
              {c.href && (
                <Link href={c.href} className="btn mt-auto self-end after:absolute after:inset-0">
                  Расследовать <CaretRight size={14} weight="bold" />
                </Link>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* авторам */}
      <section id="authors" className="mt-14 scroll-mt-24">
        <TornTitle className="relative z-10">Для авторов</TornTitle>
        <div className="paper -mt-5 grid items-center gap-6 px-8 pb-7 pt-12 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="flex items-center gap-4">
            <Feather size={46} weight="fill" className="shrink-0 text-red" />
            <p className="text-[16px] leading-snug">
              Придумывайте свои дела сами или вместе с ИИ. <b>Раздел готовится.</b>
            </p>
          </div>
          {AUTHOR.map((a) => (
            <div key={a.text} className="flex flex-col items-center gap-2 text-center text-[15px] md:border-l md:border-paper-line">
              <a.icon size={34} className="text-red" /> {a.text}
            </div>
          ))}
        </div>
      </section>

      {/* финальный призыв */}
      <section className="relative mt-16 drop-shadow-[0_14px_20px_rgba(0,0,0,.5)]">
        <div className="paper torn flex flex-wrap items-center justify-between gap-6 rounded-none py-10 pl-10 pr-12 md:pl-44">
          <div>
            <h2 className="font-display text-[30px] font-black italic leading-tight">Готовы раскрыть дело?</h2>
            <Scribble className="h-3 w-72" />
            <p className="mt-2 text-[16px]">Проверьте свой SQL и почувствуйте себя детективом.</p>
          </div>
          <Link href={start} className="btn !rounded-xl !px-7 !py-4 !text-[17px]">
            <Play size={19} weight="fill" /> Начать расследование
          </Link>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/magnifier.webp" alt="" aria-hidden className="pointer-events-none absolute -bottom-6 -left-6 hidden w-[190px] md:block" />
      </section>
    </div>
  );
}
