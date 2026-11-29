import Image from "next/image";
import { FolderSimple, Target } from "@phosphor-icons/react/dist/ssr";
import { Paperclip } from "@/components/decor";
import { PaperCard } from "./paper-card";

export function BriefCard({ brief, goal, image }: { brief: string; goal: string; image?: string }) {
  const [first, ...rest] = brief.split(". ");
  return (
    <PaperCard icon={<FolderSimple size={26} weight="fill" className="text-red" />} title="Бриф">
      {image && (
        <div className="relative mx-auto mb-4 mt-1 w-[92%] -rotate-[2.5deg] bg-[#fbf8f2] p-2 pb-3 shadow-[3px_6px_12px_rgba(0,0,0,.35)]">
          <Paperclip className="-top-5 right-5 z-10 h-14 w-5 rotate-[24deg]" />
          <div className="relative aspect-[16/9] overflow-hidden">
            <Image src={image} alt="Место происшествия" fill sizes="280px" className="object-cover" />
          </div>
        </div>
      )}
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
    </PaperCard>
  );
}
