"use client";

import Image from "next/image";
import { useState } from "react";
import { ImageSquare, UploadSimple } from "@phosphor-icons/react";
import { Block, Field } from "./fields";
import type { DraftStore } from "./use-draft";

export function AboutSection({ store, coverUrl, onCover }: { store: DraftStore; coverUrl: string | null; onCover: () => void }) {
  const { draft, updateCase, saveCover } = store;
  const [over, setOver] = useState(false);
  const [loading, setLoading] = useState(false);

  const upload = async (file?: File) => {
    if (!file || loading) return;
    setLoading(true);
    if (await saveCover(file)) onCover();
    setLoading(false);
  };

  return (
    <>
      <Block title="О чём дело" note="Это игрок увидит в каталоге и в начале расследования.">
        <div className="grid gap-5">
          <Field label="Название">
            <input className="field text-[17px] font-semibold" value={draft.title} maxLength={200} placeholder="Например, «Ночная смена»"
              onChange={(e) => updateCase({ title: e.target.value })} />
          </Field>
          <Field label="Фабула" note="Что случилось, кто под подозрением, с чего начать. Виновного не раскрывайте.">
            <textarea className="field min-h-[220px] leading-relaxed" value={draft.brief} maxLength={10000}
              placeholder="В ночь на 14 марта со склада пропал груз. Камеры молчат, но журнал пропусков помнит всех…"
              onChange={(e) => updateCase({ brief: e.target.value })} />
          </Field>
        </div>
      </Block>

      <Block title="Обложка" note="PNG, JPEG или WebP до 5 МБ. Лучше горизонтальная. Можно обойтись без неё.">
        <label
          className={`relative grid min-h-[200px] place-items-center overflow-hidden rounded-lg border-2 border-dashed transition-colors focus-within:border-red ${over ? "border-red bg-red/10" : "border-paper-line bg-black/20 hover:border-ink-soft"}`}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); void upload(e.dataTransfer.files[0]); }}
        >
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only"
            onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
          {coverUrl && <Image src={coverUrl} alt="Обложка дела" fill unoptimized sizes="800px" className="object-cover" />}
          <span className={`relative flex items-center gap-2 text-sm ${coverUrl ? "self-end justify-self-end m-3 rounded-lg bg-black/75 px-3 py-2" : "flex-col p-6 text-center text-ink-soft"}`}>
            {coverUrl ? <UploadSimple size={17} /> : <ImageSquare size={34} />}
            {loading ? "Загружаем…" : coverUrl ? "Заменить" : "Перетащите картинку сюда или нажмите, чтобы выбрать"}
          </span>
        </label>
      </Block>
    </>
  );
}
