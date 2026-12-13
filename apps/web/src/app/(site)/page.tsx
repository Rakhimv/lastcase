import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CaretRight, Code, Crosshair, Database, Feather, FolderSimple, PencilLine, Play, ShareNetwork } from "@phosphor-icons/react/dist/ssr";
import { Paperclip, Scribble } from "@/components/decor";
import { QueryDemo } from "@/components/site/query-demo";
import { SectionTitle } from "@/components/site/section-title";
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
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      {/* первый экран */}
      <section className="relative grid items-center gap-6 pb-14 pt-12 lg:min-h-[520px] lg:grid-cols-[1fr_1fr]">
        {/* папка дела: текст лежит на листе, координаты листа — в процентах от картинки */}
        <div className="animate-rise relative z-10 aspect-[1300/968] w-full max-w-[600px] -rotate-[2deg] [container-type:inline-size]">
          <Image src="/assets/hero-folder.webp" alt="" fill priority sizes="(min-width: 1024px) 600px, 100vw" className="object-contain drop-shadow-[0_24px_40px_rgba(0,0,0,.7)]" />
          <div className="on-paper absolute left-[14%] right-[20%] top-[21%] bottom-[10%] flex flex-col">
            <p className="font-code text-[max(11px,2.3cqw)] font-medium uppercase tracking-[0.18em] text-red">Детективная SQL-игра</p>
            <h1 className="mt-[2.5cqw] font-display text-[max(22px,6.4cqw)] font-bold leading-[1.05] tracking-tight text-ink">
              Раскройте дело одним запросом
            </h1>
            <Scribble className="mt-[1cqw] h-[2.4cqw] w-[48cqw]" />
            <p className="mt-[2.5cqw] max-w-[62cqw] text-[max(13px,2.85cqw)] leading-snug text-ink-soft">
              Изучайте улики, сверяйте алиби и находите виновных — в настоящей базе PostgreSQL.
            </p>
            <div className="mt-auto">
              <Link href={start} className="btn !rounded-xl !px-[3.6cqw] !py-[2.2cqw] !text-[max(14px,2.9cqw)]">
                <Play size={18} weight="fill" /> Начать расследование
              </Link>
            </div>
          </div>
        </div>

        <div aria-hidden className="relative hidden h-[440px] lg:block">
          {/* нуарный контровой свет: светлая дымка за спиной, на её фоне тёмный силуэт читается */}
          <div className="absolute -bottom-6 right-[-60px] h-[560px] w-[460px] bg-[radial-gradient(closest-side,rgba(255,178,100,.55),rgba(255,140,60,.18)_55%,transparent)] blur-[6px]" />
          <Image src="/assets/detective.webp" alt="" width={700} height={935} priority className="detective-rim absolute -bottom-14 right-[-10px] w-[370px]" />
          <svg className="absolute inset-0 z-20 h-full w-full overflow-visible">
            <g className="drop-shadow-[1px_3px_2px_rgba(0,0,0,.6)]">
              <path pathLength="1" className="animate-draw" d="M135 28 Q80 120 61 207 M61 207 Q145 262 222 252 M135 28 Q205 130 222 252 M222 252 Q340 250 388 346" fill="none" stroke="#c4161c" strokeWidth="2" />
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
            <div key={p.src} style={{ animationDelay: `${-p.src.length % 5}s` }} className={`animate-float absolute z-10 bg-[#efe8da] p-2 shadow-[5px_10px_20px_rgba(0,0,0,.65)] ${p.cls}`}>
              <Paperclip className="-top-5 right-4 z-10 h-12 w-5 rotate-[20deg]" />
              <div className="relative h-full w-full overflow-hidden">
                <Image src={p.src} alt="" fill sizes="220px" className="object-cover" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* как это работает */}
      <section id="how" className="scroll-mt-24">
        <SectionTitle className="mx-auto mb-6">Как это работает</SectionTitle>
        <ol className="grid items-stretch gap-4 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
          {STEPS.map((s, i) => (
            <li key={s.title} className="contents">
              {i > 0 && <ArrowRight size={26} weight="bold" className="mx-auto hidden self-center text-red md:block" />}
              <div className="panel scroll-rise lift flex gap-4 p-5">
                <s.icon size={38} weight={i === 0 ? "fill" : "bold"} className="shrink-0 text-red" />
                <div>
                  <h3 className="font-display text-[17px] font-semibold">{s.title}</h3>
                  <p className="mt-1 text-[14px] leading-snug text-ink-soft">{s.text}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* живой пример */}
      {getCase("last-commit") && (
        <section className="mt-14 sm:mt-16">
          <SectionTitle className="mb-6">Пример расследования</SectionTitle>
          <div className="panel scroll-rise p-3 sm:p-6">
            <QueryDemo slug="last-commit" />
          </div>
        </section>
      )}

      {/* дела */}
      <section className="mt-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <SectionTitle>Дела для расследования</SectionTitle>
          <Link href="/cases" className="btn">
            Все дела <ArrowRight size={15} weight="bold" />
          </Link>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {cards.map((c) => (
            <article key={c.title} className={`panel scroll-rise relative flex flex-col p-4 ${c.href ? "lift" : "grayscale-[.75]"}`}>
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
                  <h3 className="font-display text-[19px] font-semibold leading-tight">{c.title}</h3>
                  <Scribble className="h-2 w-full" />
                </div>
              </div>
              <p className="mb-4 mt-2 text-[14px] leading-snug text-ink-soft">{c.text}</p>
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
      <section id="authors" className="mt-16 scroll-mt-24">
        <SectionTitle className="mb-6">Для авторов</SectionTitle>
        <div className="panel scroll-rise grid items-center gap-5 px-5 py-6 sm:px-8 sm:py-7 md:grid-cols-[1.5fr_3fr]">
          <div className="flex items-center gap-4">
            <Feather size={42} weight="fill" className="shrink-0 text-red" />
            <div>
              <p className="text-[16px] leading-snug">Придумывайте свои дела сами или вместе с ИИ.</p>
              <Link href="/author/cases" className="btn mt-3">Создать дело</Link>
            </div>
          </div>
          {/* на телефоне — три плитки в ряд под текстом, на широком — колонки с разделителями */}
          <div className="grid grid-cols-3 gap-2 border-t border-paper-line pt-5 md:gap-0 md:border-t-0 md:pt-0">
            {AUTHOR.map((a) => (
              <div key={a.text} className="flex flex-col items-center gap-2 text-center text-[13px] leading-tight sm:text-[15px] md:border-l md:border-paper-line">
                <a.icon size={30} className="text-red" /> {a.text}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* финальный призыв */}
      <section className="scroll-rise relative mt-16">
        <div className="panel flex flex-wrap items-center justify-between gap-6 !border-red/40 px-6 py-8 sm:py-10 sm:pl-10 sm:pr-12 md:pl-44">
          <div>
            <h2 className="font-display text-[26px] font-semibold leading-tight sm:text-[30px]">Готовы раскрыть дело?</h2>
            <Scribble className="h-3 w-56 sm:w-72" />
            <p className="mt-2 text-[16px]">Проверьте свой SQL и почувствуйте себя детективом.</p>
          </div>
          <Link href={start} className="btn w-full justify-center !rounded-xl !px-7 !py-4 !text-[17px] sm:w-auto">
            <Play size={19} weight="fill" /> Начать расследование
          </Link>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/magnifier.webp" alt="" aria-hidden className="pointer-events-none absolute -bottom-6 -left-6 hidden w-[190px] md:block" />
      </section>
    </div>
  );
}
