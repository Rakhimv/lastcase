"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle, Play, Plus, WarningCircle, X } from "@phosphor-icons/react";
import { isCorrectAnswer, type EvidenceIcon, type QueryResponse, type SchemaTable } from "@lastcase/shared";
import { EVIDENCE_ICONS } from "@/components/game/evidence-icon";
import { rowsWord } from "@/components/game/results-card";
import type { DraftStage } from "@/lib/draft-types";
import { evidenceIconLabels } from "@/lib/evidence-icon-labels";
import { Block, DeleteButton, Field } from "./fields";
import type { DraftStore } from "./use-draft";

const SqlEditor = dynamic(() => import("@/components/game/sql-editor").then((m) => m.SqlEditor), {
  ssr: false,
  loading: () => <div className="p-4 text-sm text-ink-soft">Загружаем редактор…</div>,
});

const MAX_HINTS = 5;

export type Run = { sql: string; result: QueryResponse };

/** Сходится ли решение с ответом. null — запрос ещё не выполняли или его поменяли */
export function verdict(stage: DraftStage, run?: Run): { ok: boolean; text: string } | null {
  if (!run || run.sql !== stage.referenceSql) return null;
  const { result } = run;
  if (result.error) return { ok: false, text: "Запрос не выполнился" };
  const value = result.rows[0]?.[0];
  if (result.rowCount !== 1 || value == null) {
    return { ok: false, text: `Нужна одна строка с ответом в первом столбце, а вернулось: ${result.rowCount} ${rowsWord(result.rowCount)}` };
  }
  if (!stage.answer.trim()) return { ok: false, text: "Запрос работает. Осталось указать ответ" };
  if (!isCorrectAnswer(stage, String(value))) return { ok: false, text: `Запрос вернул «${value}», а ответ указан другой` };
  return { ok: true, text: "Решение сходится с ответом" };
}

export function StageSection({ stage, total, store, schema, run, onRun, onDeleted }: {
  stage: DraftStage;
  total: number;
  store: DraftStore;
  schema: SchemaTable[];
  run?: Run;
  /** Возвращает текст ошибки или null */
  onRun: () => Promise<string | null>;
  onDeleted: () => void;
}) {
  const [running, setRunning] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const update = (patch: Parameters<DraftStore["updateStage"]>[1]) => store.updateStage(stage.id, patch);

  const execute = async () => {
    if (running || !stage.referenceSql.trim()) return;
    setRunning(true);
    setProblem(await onRun());
    setRunning(false);
  };

  const result = run?.result.error ? null : run?.result;
  const found = result?.rowCount === 1 ? result.rows[0]?.[0] : null;
  const failure = problem ?? run?.result.error?.message;
  const check = verdict(stage, run);

  return (
    <>
      <Block
        title={`Этап ${stage.position} из ${total}`}
        note="Что игрок должен выяснить."
        action={
          <div className="flex flex-wrap items-center gap-1">
            <button type="button" className="btn-ghost" disabled={stage.position === 1} onClick={() => store.moveStage(stage.id, -1)} title="Сделать раньше" aria-label="Сделать этап раньше">
              <ArrowUp size={16} />
            </button>
            <button type="button" className="btn-ghost" disabled={stage.position === total} onClick={() => store.moveStage(stage.id, 1)} title="Сделать позже" aria-label="Сделать этап позже">
              <ArrowDown size={16} />
            </button>
            <DeleteButton label="Удалить" question="Удалить этап?" onDelete={async () => { if (await store.deleteStage(stage.id)) onDeleted(); }} />
          </div>
        }
      >
        <div className="grid gap-5">
          <Field label="Название" note="Видно игроку заранее, поэтому без спойлеров.">
            <input className="field font-semibold" value={stage.title} maxLength={200} onChange={(e) => update({ title: e.target.value })} />
          </Field>
          <Field label="Вопрос игроку">
            <textarea className="field min-h-[100px]" value={stage.question} maxLength={10000}
              placeholder="Кто последним вошёл на склад в ночь кражи? Введите имя и фамилию."
              onChange={(e) => update({ question: e.target.value })} />
          </Field>
        </div>
      </Block>

      <Block
        title="Решение"
        note="Запрос возвращает одну строку, ответ — в первом столбце. Игрок его не увидит."
        action={
          <button type="button" className="btn" disabled={running || !stage.referenceSql.trim()} onClick={execute} title="Ctrl + Enter">
            <Play size={14} weight="fill" /> {running ? "Выполняем…" : "Выполнить"}
          </button>
        }
      >
        <div className="h-[220px] overflow-hidden rounded-lg border border-paper-line bg-editor focus-within:border-red">
          <SqlEditor value={stage.referenceSql} onChange={(v) => update({ referenceSql: v })} onRun={execute} schema={schema} fontSize={14} />
        </div>

        {failure && <p role="alert" className="mt-3 rounded-lg border border-red/40 bg-red/10 p-3 font-mono text-[13px]">{failure}</p>}
        {result && !problem && (
          <div className="paper-scroll animate-reveal mt-3 max-h-[230px] overflow-auto rounded-lg border border-paper-line bg-black/25">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr>
                  {result.columns.map((c, i) => (
                    <th key={i} className="sticky top-0 border-b border-paper-line bg-[#2a211e] px-3 py-1.5 text-left font-mono">{c.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.rows.slice(0, 100).map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j} className="whitespace-nowrap border-b border-paper-line/60 px-3 py-1.5">
                        {cell === null ? <i className="text-ink-soft">NULL</i> : String(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
                {!result.rowCount && <tr><td className="p-3 text-ink-soft">Запрос ничего не нашёл</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-5">
          <Field label="Ответ" note={<>Несколько вариантов разделяйте чертой: <code>Анна Орлова|Орлова</code>. Регистр и кавычки не важны.</>}>
            <input className="field" value={stage.answer} maxLength={500} onChange={(e) => update({ answer: e.target.value })} />
          </Field>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-[13px]">
            {check && (
              <span className={`flex items-center gap-1.5 ${check.ok ? "text-[#63cf8d]" : "text-gold"}`}>
                {check.ok ? <CheckCircle size={17} weight="fill" /> : <WarningCircle size={17} weight="fill" />} {check.text}
              </span>
            )}
            {found != null && !isCorrectAnswer(stage, String(found)) && (
              <button type="button" className="btn-ghost" onClick={() => update({ answer: String(found) })}>Взять «{String(found)}» как ответ</button>
            )}
          </div>
        </div>
      </Block>

      <Block
        title="Подсказки"
        note="От лёгкого намёка к почти готовому решению. Хватит двух-трёх."
        action={stage.hints.length < MAX_HINTS && (
          <button type="button" className="btn-ghost" onClick={() => update({ hints: [...stage.hints, ""] })}><Plus size={15} weight="bold" /> Подсказка</button>
        )}
      >
        {stage.hints.length ? (
          <ol className="grid gap-2.5">
            {stage.hints.map((hint, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-2.5 w-5 shrink-0 text-center text-[13px] font-bold text-gold">{i + 1}</span>
                <textarea rows={2} className="field flex-1" aria-label={`Подсказка ${i + 1}`} value={hint} maxLength={2000}
                  onChange={(e) => update({ hints: stage.hints.map((h, j) => (j === i ? e.target.value : h)) })} />
                <button type="button" className="p-2.5 text-ink-soft hover:text-red" aria-label={`Удалить подсказку ${i + 1}`}
                  onClick={() => update({ hints: stage.hints.filter((_, j) => j !== i) })}>
                  <X size={15} weight="bold" />
                </button>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-ink-soft">Подсказок пока нет.</p>
        )}
      </Block>

      <Block title="Улика" note="Её игрок получает за верный ответ. Хорошая улика ведёт к следующему этапу.">
        <div className="grid gap-5">
          <Field label="Название">
            <input className="field" value={stage.evidenceTitle} maxLength={200} placeholder="Пропуск Орловой" onChange={(e) => update({ evidenceTitle: e.target.value })} />
          </Field>
          <Field label="Описание">
            <textarea className="field min-h-[80px]" value={stage.evidenceDescription} maxLength={10000}
              placeholder="Вход в 21:40, хотя смена закончилась в шесть." onChange={(e) => update({ evidenceDescription: e.target.value })} />
          </Field>
          <fieldset>
            <legend className="mb-1.5 text-[13px] font-semibold">Иконка</legend>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(evidenceIconLabels) as EvidenceIcon[]).map((icon) => {
                const Icon = EVIDENCE_ICONS[icon];
                return (
                  <button key={icon} type="button" aria-pressed={stage.evidenceIcon === icon} aria-label={evidenceIconLabels[icon]} title={evidenceIconLabels[icon]}
                    onClick={() => update({ evidenceIcon: stage.evidenceIcon === icon ? null : icon })}
                    className="grid h-12 w-12 place-items-center rounded-lg border border-paper-line bg-black/20 text-ink-soft hover:text-ink aria-pressed:border-red aria-pressed:bg-red/15 aria-pressed:text-ink">
                    <Icon size={24} weight="duotone" />
                  </button>
                );
              })}
            </div>
          </fieldset>
          <Field label="Картинка вместо иконки" note="Ссылка https, необязательно.">
            <input className="field" type="url" value={stage.evidenceImage ?? ""} maxLength={2000} placeholder="https://…" onChange={(e) => update({ evidenceImage: e.target.value || null })} />
          </Field>
        </div>
      </Block>
    </>
  );
}
