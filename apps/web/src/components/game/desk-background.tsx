import Image from "next/image";

/*
 * Один и тот же снимок стола двумя слоями: лампа прижата к левому краю, книги — к правому,
 * посередине слои плавно перетекают. Высота подобрана так, чтобы абажур был ниже пунктов меню
 * (≈370px сверху; абажур — на 57.5% высоты снимка от его низа).
 */
const HEIGHT = "h-[max(420px,calc((100vh_-_372px)/0.575))]";

const LAYERS = [
  { side: "left-0", mask: "[mask-image:linear-gradient(to_right,black_45%,transparent_66%)]" },
  { side: "right-0", mask: "[mask-image:linear-gradient(to_right,transparent_45%,black_66%)]" },
];

export function DeskBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-[#100c0b]" aria-hidden>
      {LAYERS.map((l) => (
        <div key={l.side} className={`absolute inset-0 ${l.mask}`}>
          <div
            className={`absolute bottom-0 aspect-[1672/941] ${l.side} ${HEIGHT} [mask-image:linear-gradient(to_bottom,transparent,black_22%)]`}
          >
            <Image src="/assets/bg-desk.webp" alt="" fill priority quality={90} sizes="100vw" />
          </div>
        </div>
      ))}
    </div>
  );
}
