"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ImportedTable } from "@lastcase/shared";
import {
  addStageAction, deleteStageAction, deleteTableAction, importTableAction, loadDraftAction, reorderStagesAction,
  saveCoverAction, saveTableAction, updateCaseAction, updateStageAction, type Result,
} from "@/app/author/cases/actions";
import type { CasePatch, Draft, StagePatch } from "@/lib/draft-types";

type Saved = { previous: string; version: string };
type Job = { patch: object; send: (patch: never) => Promise<Result<Saved>> };
export type SaveState = "saved" | "dirty" | "saving" | "error";

const SAVE_DELAY = 700;
const POLL_DELAY = 4000;
const offline = { ok: false as const, error: "Нет связи с сервером. Правки не сохранены." };

/**
 * Черновик с автосохранением. Правки сразу видны на экране, на сервер уходят пачкой
 * через SAVE_DELAY. Если дело поменялось снаружи (MCP, другая вкладка) — подтягиваем.
 */
export function useDraft(initial: Draft, onExternalChange: () => void) {
  const [draft, setDraft] = useState(initial);
  const [state, setState] = useState<SaveState>("saved");
  const [error, setError] = useState("");
  const version = useRef(initial.version);
  // имена таблиц на сервере: по ним сервер понимает, что таблицу переименовали
  const tableNames = useRef(initial.tables.map((t) => t.name));
  const jobs = useRef(new Map<string, Job>());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const chain = useRef<Promise<boolean>>(Promise.resolve(true));
  const busy = useRef(0);

  // между нашими правками вклинилась чужая — версию не двигаем, опрос заберёт дело целиком
  const noteVersion = useCallback((saved: Saved) => {
    if (saved.previous === version.current) version.current = saved.version;
  }, []);

  const reload = useCallback(async () => {
    const known = version.current;
    const result = await loadDraftAction(initial.id, known).catch(() => offline);
    if (!result.ok || !result.data || jobs.current.size || busy.current || version.current !== known) return false;
    version.current = result.data.version;
    tableNames.current = result.data.tables.map((t) => t.name);
    setDraft(result.data);
    return true;
  }, [initial.id]);

  /** Сохраняет всё накопленное. false — что-то не сохранилось */
  const flush = useCallback((): Promise<boolean> => {
    clearTimeout(timer.current);
    chain.current = chain.current.then(async () => {
      const batch = [...jobs.current];
      if (!batch.length) return true;
      jobs.current.clear();
      busy.current++;
      setState("saving");
      let problem = "";
      for (const [key, job] of batch) {
        const result = await job.send(job.patch as never).catch(() => offline);
        if (result.ok) noteVersion(result.data);
        else {
          problem = result.error;
          // вернём в очередь: следующая правка или публикация попробует ещё раз
          const newer = jobs.current.get(key);
          jobs.current.set(key, { ...job, patch: { ...job.patch, ...newer?.patch } });
        }
      }
      busy.current--;
      setError(problem);
      setState(problem ? "error" : jobs.current.size ? "dirty" : "saved");
      return !problem;
    });
    return chain.current;
  }, [noteVersion]);

  const enqueue = useCallback((key: string, patch: object, send: Job["send"]) => {
    jobs.current.set(key, { patch: { ...jobs.current.get(key)?.patch, ...patch }, send });
    setState("dirty");
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY);
  }, [flush]);

  /** Действие, которое нельзя откладывать: сначала сохраняем правки, потом выполняем */
  const perform = useCallback(async <T extends Saved>(work: () => Promise<Result<T>>): Promise<T | null> => {
    await flush();
    busy.current++;
    const result = await work().catch(() => offline);
    busy.current--;
    if (!result.ok) {
      setError(result.error);
      setState("error");
      return null;
    }
    noteVersion(result.data);
    setError("");
    if (!jobs.current.size) setState("saved");
    return result.data;
  }, [flush, noteVersion]);

  useEffect(() => {
    const poll = setInterval(async () => {
      if (document.hidden || jobs.current.size || busy.current) return;
      if (await reload()) onExternalChange();
    }, POLL_DELAY);
    const warn = (event: BeforeUnloadEvent) => {
      if (jobs.current.size || busy.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      clearInterval(poll);
      window.removeEventListener("beforeunload", warn);
      // ушли по ссылке внутри сайта — досохраняем
      void flush();
    };
  }, [reload, flush, onExternalChange]);

  const id = initial.id;

  return {
    draft, state, error, flush, reload,

    updateCase(patch: CasePatch) {
      setDraft((d) => ({ ...d, ...patch }));
      enqueue("case", patch, (p: CasePatch) => updateCaseAction(id, p));
    },

    updateStage(stageId: string, patch: StagePatch) {
      setDraft((d) => ({ ...d, stages: d.stages.map((s) => (s.id === stageId ? { ...s, ...patch } : s)) }));
      enqueue(`stage:${stageId}`, patch, (p: StagePatch) => updateStageAction(id, stageId, p));
    },

    async addStage(): Promise<string | null> {
      const title = `Этап ${draft.stages.length + 1}`;
      const saved = await perform(() => addStageAction(id, title));
      if (!saved) return null;
      setDraft((d) => ({
        ...d,
        stages: [...d.stages, {
          id: saved.result, position: d.stages.length + 1, title, question: "", answer: "", referenceSql: "", hints: [],
          evidenceTitle: "", evidenceDescription: "", evidenceIcon: null, evidenceImage: null,
        }],
      }));
      return saved.result;
    },

    async deleteStage(stageId: string): Promise<boolean> {
      jobs.current.delete(`stage:${stageId}`);
      if (!(await perform(() => deleteStageAction(id, stageId)))) return false;
      setDraft((d) => ({ ...d, stages: d.stages.filter((s) => s.id !== stageId).map((s, i) => ({ ...s, position: i + 1 })) }));
      return true;
    },

    async moveStage(stageId: string, by: -1 | 1) {
      const order = draft.stages.map((s) => s.id);
      const from = order.indexOf(stageId);
      if (from + by < 0 || from + by >= order.length) return;
      [order[from], order[from + by]] = [order[from + by], order[from]];
      if (!(await perform(() => reorderStagesAction(id, order)))) return;
      setDraft((d) => ({ ...d, stages: order.flatMap((sid, i) => d.stages.filter((s) => s.id === sid).map((s) => ({ ...s, position: i + 1 }))) }));
    },

    updateTable(index: number, table: ImportedTable) {
      setDraft((d) => ({ ...d, tables: d.tables.map((t, i) => (i === index ? table : t)) }));
      enqueue(`table:${index}`, table, async (t: ImportedTable) => {
        const result = await saveTableAction(id, tableNames.current[index], t.name, t.columns.map((c) => c.name), t.rows);
        if (result.ok) {
          tableNames.current[index] = t.name;
          // тип столбца определяет сервер
          const { columns } = result.data.table;
          setDraft((d) => ({
            ...d,
            tables: d.tables.map((now, i) => (i === index
              ? { ...now, columns: now.columns.map((c) => columns.find((saved) => saved.name === c.name) ?? c) }
              : now)),
          }));
        }
        return result;
      });
    },

    /** Новая таблица из CSV; возвращает её место в списке */
    async importTable(name: string, csv: string): Promise<number | null> {
      const saved = await perform(() => importTableAction(id, name, csv));
      if (!saved) return null;
      version.current = ""; // заберём дело с сервера вместе с разобранной таблицей
      await reload();
      return tableNames.current.indexOf(name);
    },

    async deleteTable(index: number): Promise<boolean> {
      jobs.current.delete(`table:${index}`);
      if (!(await perform(() => deleteTableAction(id, tableNames.current[index])))) return false;
      tableNames.current.splice(index, 1);
      setDraft((d) => ({ ...d, tables: d.tables.filter((_, i) => i !== index) }));
      return true;
    },

    async saveCover(file: File): Promise<boolean> {
      const form = new FormData();
      form.set("cover", file);
      if (!(await perform(() => saveCoverAction(id, form)))) return false;
      setDraft((d) => ({ ...d, hasCover: true }));
      return true;
    },
  };
}

export type DraftStore = ReturnType<typeof useDraft>;
