"use client";

import { useCallback, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { CaretRight, CircleNotch, Crosshair } from "@phosphor-icons/react";
import type { Evidence, PublicCase, QueryResponse } from "@lastcase/shared";
import { checkAnswer, getHint, runQuery } from "@/app/(game)/case/[slug]/actions";
import { Modal, Toast, type ToastKind } from "@/components/ui";
import type { Viewer } from "@/lib/auth-session";
import { useLocalState } from "@/lib/use-local-state";
import { BriefCard } from "./brief-card";
import { CaseHeader } from "./case-header";
import { DeskBackground } from "./desk-background";
import { EvidenceCard } from "./evidence-card";
import { HypothesesCard, type Hypothesis } from "./hypotheses-card";
// доска открывается по кнопке — отдельный чанк, не тормозит открытие дела
const InvestigationBoard = dynamic(() => import("./investigation-board").then((m) => m.InvestigationBoard), {
  ssr: false,
  loading: () => <div className="fixed inset-0 z-40 bg-black/60" />,
});
import { ProgressCard } from "./progress-card";
import { ResultsCard } from "./results-card";
import { SchemaCard, SchemaModal } from "./schema-card";
import { MobileBar, Sidebar } from "./sidebar";
import { SqlCard } from "./sql-card";
import type { SqlTabs } from "./sql-tabs";
import { TopBar } from "./top-bar";

type Progress = {
  solved: number;
  /** по индексам этапов; null — этап пропущен финальным обвинением */
  evidence: Evidence[];
  /** stageId -> сколько подсказок открыто */
  hints: Record<number, string[]>;
  wrong: number;
  queries: number;
};

const EMPTY: Progress = { solved: 0, evidence: [], hints: {}, wrong: 0, queries: 0 };
const NO_HYPOTHESES: Hypothesis[] = [];

export function CaseScreen({ data, datasetSlug, viewer }: { data: PublicCase; datasetSlug: string; viewer: Promise<Viewer | null> }) {
  const key = (k: string) => `lastcase:${data.slug}:${k}`;
  const [savedProgress, setSavedProgress] = useLocalState<Progress>(key("progress"), EMPTY);
  // старый или неполный прогресс из localStorage дополняем полями по умолчанию
  const progress = useMemo(() => ({ ...EMPTY, ...savedProgress }), [savedProgress]);
  const setProgress = useCallback(
    (next: Progress | ((p: Progress) => Progress)) =>
      setSavedProgress((p) => (typeof next === "function" ? next({ ...EMPTY, ...p }) : next)),
    [setSavedProgress],
  );
  const [hypotheses, setHypotheses] = useLocalState<Hypothesis[]>(key("hypotheses"), NO_HYPOTHESES);
  const [favorite, setFavorite] = useLocalState<boolean>(key("fav"), false);
  const [fontSize, setFontSize] = useLocalState<number>("lastcase:editor-font", 15);

  // вкладки редактора: несколько запросов рядом, переживают перезагрузку
  const firstTabs = useMemo<SqlTabs>(
    () => ({ active: 1, list: [{ id: 1, sql: `SELECT *
FROM "${data.schema[0]?.name ?? "..."}"
LIMIT 10;` }] }),
    [data.schema],
  );
  const [tabs, setTabs] = useLocalState<SqlTabs>(key("tabs"), firstTabs);
  const sqlText = tabs.list.find((t) => t.id === tabs.active)?.sql ?? "";
  const setSqlText = useCallback(
    (sql: string) => setTabs((t) => ({ ...t, list: t.list.map((x) => (x.id === t.active ? { ...x, sql } : x)) })),
    [setTabs],
  );
  const [result, setResult] = useState<QueryResponse | null>(null);
  const [running, startRun] = useTransition();
  const [expanded, setExpanded] = useState<"sql" | "result" | null>(null);
  const [boardOpen, setBoardOpen] = useState(false);
  const [modal, setModal] = useState<"schema" | "settings" | "accuse" | "closed" | null>(null);
  const [toast, setToast] = useState<{ id: number; text: string; kind: ToastKind } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const n = data.stages.length;
  const current = data.stages[Math.min(progress.solved, n - 1)];
  const hintsUsed = Object.values(progress.hints).reduce((a, h) => a + h.length, 0);
  const score = Math.max(0, 1000 - hintsUsed * 50 - progress.wrong * 100);
  const curHints = progress.hints[current.id] ?? [];
  const lastHint = curHints.length
    ? { text: curHints[curHints.length - 1], n: curHints.length, total: current.hintCount }
    : null;

  const notify = useCallback((text: string, kind: ToastKind = "info") => {
    clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), text, kind });
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  }, []);

  const run = useCallback(() => {
    if (!sqlText.trim()) return;
    startRun(async () => {
      const r = await runQuery(datasetSlug, sqlText);
      setResult(r);
      setProgress((p) => ({ ...p, queries: p.queries + 1 }));
    });
  }, [sqlText, datasetSlug, setProgress]);

  const answer = useCallback(
    async (stageId: number, value: string) => {
      const r = await checkAnswer(data.slug, stageId, value);
      const idx = data.stages.findIndex((s) => s.id === stageId);
      if (r.correct) {
        setProgress((p) => {
          const evidence = [...p.evidence];
          evidence[idx] = r.evidence;
          // финал может закрыть дело досрочно — пропущенные улики остаются под замком
          return { ...p, solved: Math.max(p.solved, idx + 1), evidence };
        });
        if (idx === n - 1) setModal("closed");
        else notify(`Новая улика: ${r.evidence.title}`, "success");
        return true;
      }
      setProgress((p) => ({ ...p, wrong: p.wrong + 1 }));
      notify("Неверно. −100 очков", "error");
      return false;
    },
    [data.slug, data.stages, n, notify, setProgress],
  );

  async function takeHint() {
    if (progress.solved >= n) return;
    const text = await getHint(data.slug, current.id, curHints.length);
    if (!text) return;
    setProgress((p) => ({ ...p, hints: { ...p.hints, [current.id]: [...(p.hints[current.id] ?? []), text] } }));
  }

  function share() {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: `LastCase — Дело №${data.caseNumber} «${data.title}»`, url }).catch(() => {});
    } else {
      navigator.clipboard.writeText(url).then(() => notify("Ссылка на дело скопирована"));
    }
  }

  function reset() {
    setProgress(EMPTY);
    setResult(null);
    setModal(null);
    notify("Дело начато заново");
  }


  return (
    <div className="relative isolate min-h-screen overflow-x-clip">
      <DeskBackground />

      <div className="flex min-h-screen">
        <Sidebar onOpenSchema={() => setModal("schema")} onOpenSettings={() => setModal("settings")} />

        <main className="min-w-0 flex-1 px-4 pb-4 pt-4 xl:pl-2">
          <div className="mx-auto flex max-w-[1500px] flex-col gap-4">
            <MobileBar onOpenSchema={() => setModal("schema")} onOpenSettings={() => setModal("settings")} />
            <div className="flex flex-wrap items-start gap-4 xl:flex-nowrap">
              <CaseHeader caseNumber={data.caseNumber} title={data.title} tagline={data.tagline} image={data.coverImage} />
              <TopBar
                viewer={viewer}
                loginHref={`/login?next=/case/${data.slug}`}
                solved={Math.min(progress.solved, n)}
                total={n}
                score={score}
                favorite={favorite}
                onToggleFavorite={() => {
                  setFavorite(!favorite);
                  notify(favorite ? "Убрано из избранного" : "Дело добавлено в избранное");
                }}
                onShare={share}
                onReset={reset}
              />
            </div>

            <div className="grid items-stretch gap-4 lg:grid-cols-[290px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_290px]">
              <div className="animate-reveal flex flex-col gap-4">
                <BriefCard brief={data.brief} goal={data.goal} image={data.coverImage} />
                <SchemaCard schema={data.schema} onOpenFull={() => setModal("schema")} onInsert={setSqlText} />
              </div>

              <div className="animate-reveal flex min-w-0 flex-col gap-4 [animation-delay:80ms]">
                <SqlCard
                  value={sqlText}
                  onChange={setSqlText}
                  tabs={tabs}
                  onTabsChange={setTabs}
                  onRun={run}
                  running={running}
                  schema={data.schema}
                  fontSize={fontSize}
                  onHint={takeHint}
                  hintsLeft={progress.solved >= n ? 0 : current.hintCount - curHints.length}
                  hint={progress.solved >= n ? null : lastHint}
                  expanded={expanded === "sql"}
                  onToggleExpand={() => setExpanded(expanded === "sql" ? null : "sql")}
                />
                <ResultsCard
                  result={result}
                  expanded={expanded === "result"}
                  onToggleExpand={() => setExpanded(expanded === "result" ? null : "result")}
                />
                <ProgressCard stages={data.stages} solved={progress.solved} onAnswer={answer} onAccuse={() => setModal("accuse")} />
              </div>

              <div className="animate-reveal flex flex-col gap-4 lg:col-span-2 xl:col-span-1 [animation-delay:160ms]">
                <EvidenceCard stages={data.stages} found={progress.evidence} />
                <HypothesesCard
                  items={hypotheses}
                  onAdd={(h) => setHypotheses((list) => [{ ...h, id: Date.now() }, ...list])}
                  onRemove={(id) => setHypotheses((list) => list.filter((h) => h.id !== id))}
                  onOpenBoard={() => setBoardOpen(true)}
                />
                <button
                  onClick={() => (progress.solved >= n ? setModal("closed") : setModal("accuse"))}
                  className="btn group !h-[70px] !rounded-xl !font-display !text-[20px] !font-extrabold"
                >
                  <Crosshair size={32} weight="bold" />
                  Назвать виновного
                  <CaretRight size={22} weight="bold" className="transition group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {expanded && <div className="fixed inset-0 z-30 bg-black/60" onClick={() => setExpanded(null)} />}

      {boardOpen && (
        <InvestigationBoard
          storageKey={key("board")}
          evidence={progress.evidence}
          hypotheses={hypotheses}
          onAddHypothesis={(h) => setHypotheses((list) => [{ ...h, id: Date.now() }, ...list])}
          onRemoveHypothesis={(id) => setHypotheses((list) => list.filter((h) => h.id !== id))}
          onClose={() => setBoardOpen(false)}
        />
      )}

      <SchemaModal open={modal === "schema"} onClose={() => setModal(null)} schema={data.schema} />

      <AccuseModal
        open={modal === "accuse"}
        onClose={() => setModal(null)}
        question={data.stages[n - 1].question}
        onSubmit={(v) => answer(data.stages[n - 1].id, v)}
      />

      <Modal open={modal === "closed"} onClose={() => setModal(null)} title={`Дело №${data.caseNumber} «${data.title}»`}>
        <div className="relative mb-2 h-36">
          <div className="animate-stamp absolute left-1/2 top-1/2 whitespace-nowrap rounded-lg border-[5px] border-red px-6 py-2 font-display text-4xl font-black uppercase tracking-[0.15em] text-red mix-blend-multiply">
            Дело закрыто
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 text-center">
          {[
            ["Очки", score],
            ["Запросов", progress.queries],
            ["Подсказок", hintsUsed],
          ].map(([k, v]) => (
            <div key={k} className="rounded-md bg-white/[.05] py-3">
              <div className="font-display text-2xl font-black">{v}</div>
              <div className="text-xs text-ink-soft">{k}</div>
            </div>
          ))}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={reset} className="btn">
            Пройти заново
          </button>
          <Link href="/cases" className="btn">
            К другим делам
          </Link>
        </div>
      </Modal>

      <Modal open={modal === "settings"} onClose={() => setModal(null)} title="Настройки">
        <label className="block text-sm font-medium">Размер шрифта редактора: {fontSize}px</label>
        <input
          type="range"
          min={12}
          max={20}
          value={fontSize}
          onChange={(e) => setFontSize(Number(e.target.value))}
          className="mt-2 w-full accent-[#e0312b]"
        />
        <div className="mt-6 flex items-center justify-between border-t border-paper-line pt-4">
          <span className="text-sm text-ink-soft">Сбросить прогресс, улики и очки этого дела</span>
          <button onClick={reset} className="btn">
            Сбросить
          </button>
        </div>
      </Modal>

      <Toast toast={toast} />
    </div>
  );
}

function AccuseModal({
  open,
  onClose,
  question,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  question: string;
  onSubmit: (v: string) => Promise<boolean>;
}) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);

  return (
    <Modal open={open} onClose={onClose} title="Назвать виновного">
      <p className="text-[15px]">{question}</p>
      <p className="mt-1 text-xs text-ink-soft">Каждое неверное обвинение — минус 100 очков.</p>
      <form
        key={shake}
        className={`mt-4 flex gap-2 ${shake ? "animate-shake" : ""}`}
        onSubmit={async (e) => {
          e.preventDefault();
          if (!value.trim() || busy) return;
          setBusy(true);
          const ok = await onSubmit(value);
          setBusy(false);
          if (ok) setValue("");
          else setShake((s) => s + 1);
        }}
      >
        <input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Имя и фамилия"
          className="flex-1 rounded-md border border-paper-line bg-black/30 px-3 py-2 outline-none focus:border-red"
        />
        <button disabled={busy} className="btn">
          {busy && <CircleNotch size={16} className="animate-spin" />}
          Обвинить
        </button>
      </form>
    </Modal>
  );
}
