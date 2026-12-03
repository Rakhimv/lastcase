import Image from "next/image";
import { Target } from "@phosphor-icons/react/dist/ssr";

export function BriefCard({ brief, goal, image }: { brief: string; goal: string; image?: string }) {
  const [first, ...rest] = brief.split(". ");
  return (
    // стопка бумаги и скрепка — картинки из макета, без фона
    <section className="on-paper relative bg-[url(/assets/brief-paper.webp)] bg-[length:100%_100%] px-7 pb-8 pt-8 drop-shadow-[0_14px_18px_rgba(0,0,0,.55)]">
      {/* скрепка держит фото за верхний край листа */}
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/assets/paperclip.webp" alt="" aria-hidden className="pointer-events-none absolute -top-3 right-10 z-10 w-9" />
      )}
      {image && (
        <div className="relative mx-auto mb-4 mt-1 w-[92%] -rotate-[2.5deg] bg-[#fbf8f2] p-2 pb-3 shadow-[3px_6px_12px_rgba(0,0,0,.35)]">
          <div className="relative aspect-[16/9] overflow-hidden">
            <Image src={image} alt="Место происшествия" fill sizes="280px" className="object-cover" />
          </div>
        </div>
      )}
      <h2 className="mb-3 font-display text-[18px] font-bold">Бриф</h2>
      <div className="space-y-2.5 text-[14px] leading-[1.45]">
        <p>{first}.</p>
        {rest.length > 0 && <p>{rest.join(". ")}</p>}
        <p className="font-bold">Найдите ответ, изучив данные.</p>
      </div>
      <div className="mt-4 flex items-start gap-3 border-t border-paper-line pt-3.5">
        <Target size={30} weight="duotone" className="shrink-0 text-red" />
        <div>
          <div className="font-display text-[15px] font-extrabold text-red">Цель:</div>
          <div className="text-[14px]">{goal}.</div>
        </div>
      </div>
    </section>
  );
}
