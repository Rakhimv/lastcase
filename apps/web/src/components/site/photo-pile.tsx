import Image from "next/image";
import { Paperclip } from "@/components/decor";

const PHOTOS = [
  { src: "/assets/fingerprint.webp", cls: "left-0 top-3 w-[118px] -rotate-[8deg] aspect-[4/5]" },
  { src: "/assets/corridor.webp", cls: "left-[112px] top-9 w-[150px] rotate-[4deg] aspect-[4/3]" },
  { src: "/assets/hotel.webp", cls: "left-[248px] top-0 w-[150px] -rotate-[2deg] aspect-[4/3]" },
];

/** Россыпь фотоулик в шапке каталога */
export function PhotoPile({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`relative h-[165px] ${className}`}>
      {/* фото падают на стол по одному */}
      {PHOTOS.map((p, i) => (
        <div key={p.src} style={{ animationDelay: `${120 + i * 140}ms` }} className={`animate-drop absolute bg-[#efe8da] p-1.5 shadow-[4px_8px_16px_rgba(0,0,0,.6)] ${p.cls}`}>
          <Paperclip className="-top-4 right-2 z-10 h-10 w-4 rotate-[20deg]" />
          <div className="relative h-full w-full overflow-hidden">
            <Image src={p.src} alt="" fill sizes="160px" className="object-cover sepia-[.2]" />
          </div>
        </div>
      ))}
    </div>
  );
}
