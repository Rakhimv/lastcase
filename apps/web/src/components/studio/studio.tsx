"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft, BookOpenText, CheckCircle, HourglassMedium, Circle, CloudCheck, CloudSlash, Database, Eye, Plus, RocketLaunch, SpinnerGap, WarningCircle,
} from "@phosphor-icons/react";
import type { SchemaTable } from "@lastcase/shared";
import { checkCaseAction, publishCaseAction, runQueryAction, unpublishCaseAction } from "@/app/author/cases/actions";
import { Modal, Toast, type ToastKind } from "@/components/ui";
import { findIssues, type Dataset, type Draft, type DraftIssue } from "@/lib/draft-types";
import { AboutSection } from "./about-section";
import { DataSection } from "./data-section";
import { CasePreview, SchemaPreview, StagePreview } from "./preview";
import { StageSection, verdict, type Run } from "./stage-section";
import { useDraft, type SaveState } from "./use-draft";

type Place = "about" | "data" | { stageId: string };

export function Studio({ initial, datasets, instant }: { initial: Draft; datasets: Dataset[]; /** Публикация без проверки — для админа */ instant: boolean }) {
  const router = useRouter();
  const [toast, setToast] = useState<{ id: number; text: string; kind: ToastKind } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const notify = useCallback((text: string, kind: ToastKind = "info") => {
    clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), text, kind });
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  const [coverKey, setCoverKey] = useState(0);
  const onExternalChange = useCallback(() => {
    setCoverKey((k) => k + 1);
    notify("Дело изменили в другом месте — показываем свежую версию");
  }, [notify]);

  const store = useDraft(initial, onExternalChange);
  const { draft } = store;
  const [place, setPlace] = useState<Place>("about");
  const [runs, setRuns] = useState<Record<string, Run>>({});
  const [found, setFound] = useState<{ draft: Draft; issues: DraftIssue[] } | null>(null);
  const [busy, setBusy] = useState<"check" | "publish" | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const schema = useMemo<SchemaTable[]>(
    () =>
      draft.tables.length
        ? draft.tables.map((t) => ({ name: t.name, description: "", columns: t.columns }))
        : (datasets.find((d) => d.slug === draft.datasetSlug)?.schema ?? []),
    [draft.tables, draft.datasetSlug, datasets],
  );

  // замечания с сервера верны, пока черновик не меняли
  const fresh = found?.draft === draft;
  const issues = fresh ? found.issues : findIssues(draft);
  const checked = fresh && !found.issues.length;
  const stage = typeof place === "object" ? draft.stages.find((s) => s.id === place.stageId) : undefined;
  const coverUrl = draft.hasCover ? `/author/cases/${draft.id}/cover?v=${coverKey}` : null;

  const go = (next: Place) => {
    setPlace(next);
    document.getElementById("studio-editor")?.scrollTo({ top: 0 });
  };

  const addStage = async () => {
    const id = await store.addStage();
    if (id) go({ stageId: id });
  };

  const run = async (stageId: string, sql: string): Promise<string | null> => {
    if (!(await store.flush())) return "Правки не сохранились. Посмотрите ошибку вверху страницы.";
    const result = await runQueryAction(draft.id, sql).catch(() => null);
    if (!result) return "Нет связи с сервером.";
    if (!result.ok) return result.error;
    setRuns((r) => ({ ...r, [stageId]: { sql, result: result.data } }));
    return null;
  };

  const verify = async (publish: boolean) => {
    if (busy) return;
    setBusy(publish ? "publish" : "check");
    const saved = await store.flush();
    const result = !saved ? null : await (publish
      ? publishCaseAction(draft.id)
      : checkCaseAction(draft.id).then((r) => (r.ok ? { ok: true as const, data: { status: "draft" as const, issues: r.data } } : r))
    ).catch(() => null);
    setBusy(null);
    if (!result) return notify(saved ? "Нет связи с сервером" : "Сначала исправьте ошибку сохранения", "error");
    if (!result.ok) return notify(result.error, "error");
    const { status, issues: left } = result.data;
    setFound({ draft, issues: left });
    if (left.length) return notify(publish ? "Публиковать рано: посмотрите замечания" : `Замечаний: ${left.length}`, "error");
    if (status === "published") router.push(`/case/${draft.id}`);
    else if (status === "review") await store.reload();
    else notify("Всё сходится, можно публиковать", "success");
  };

  if (draft.status !== "draft") {
    const published = draft.status === "published";
    const unpublish = async () => {
      const result = await unpublishCaseAction(draft.id).catch(() => null);
      if (result?.ok) await store.reload();
      else notify(result?.error ?? "Нет связи с сервером", "error");
    };
    return (
      <main className="grid min-h-dvh place-items-center p-4">
        <div className="panel w-full max-w-md p-7 text-center">
          {published ? <CheckCircle size={44} weight="fill" className="mx-auto text-green" /> : <HourglassMedium size={44} weight="fill" className="mx-auto text-gold" />}
          <h1 className="mt-3 break-words text-2xl font-bold">Дело «{draft.title}» {published ? "опубликовано" : "на проверке"}</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            {published
              ? "Чтобы править дело, верните его в черновики. До новой публикации игроки его не увидят."
              : "Админ посмотрит дело и опубликует его или вернёт с пояснением. Если нужно что-то исправить, заберите дело с проверки."}
          </p>
          <div className="mt-6 grid gap-2.5">
            {published && <Link href={`/case/${draft.id}`} className="btn min-h-11">Открыть как игрок</Link>}
            <button type="button" className="btn-ghost min-h-11 justify-center" onClick={unpublish}>{published ? "Вернуть в черновики" : "Забрать с проверки"}</button>
            <Link href="/author/cases" className="btn-ghost min-h-11 justify-center">В мастерскую</Link>
          </div>
        </div>
        <Toast toast={toast} />
      </main>
    );
  }

  const unfinished = (where: DraftIssue["where"]) =>
    issues.some((i) => (typeof where === "object" ? typeof i.where === "object" && i.where.stageId === where.stageId : i.where === where));

  const sidePanel = (
    <div className="grid gap-6">
      <section>
        <h2 className="studio-label">{place === "data" ? "Схема базы" : "Как увидит игрок"}</h2>
        {stage ? <StagePreview stage={stage} /> : place === "data" ? <SchemaPreview schema={schema} /> : <CasePreview draft={draft} coverUrl={coverUrl} />}
      </section>
      {stage && (
        <section>
          <h2 className="studio-label">Таблицы для запроса</h2>
          <SchemaPreview schema={schema} />
        </section>
      )}
    </div>
  );

  const checklist = <Checklist issues={issues} checked={checked} onGo={go} onAddStage={addStage} />;

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <header className="z-20 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-white/10 bg-[#100c0b]/95 px-4 py-2.5 max-lg:sticky max-lg:top-0">
        <Link href="/author/cases" className="btn-ghost -ml-2" title="В мастерскую" aria-label="В мастерскую"><ArrowLeft size={18} weight="bold" /></Link>
        <Image src="/assets/logo-mark.webp" alt="" width={36} height={36} className="hidden h-9 w-auto sm:block" />
        <div className="min-w-[150px] flex-1">
          <h1 className="truncate text-[16px] font-bold leading-tight">{draft.title || "Без названия"}</h1>
          <SaveStatus state={store.state} error={store.error} onRetry={store.flush} />
        </div>
        <button type="button" className="btn-ghost xl:hidden" onClick={() => setPreviewOpen(true)} aria-label="Предпросмотр">
          <Eye size={18} /><span className="hidden sm:inline">Предпросмотр</span>
        </button>
        <button type="button" className="btn-ghost" disabled={!!busy} onClick={() => verify(false)}>{busy === "check" ? "Проверяем…" : "Проверить"}</button>
        <button type="button" className="btn" disabled={!!busy} onClick={() => verify(true)}>
          <RocketLaunch size={16} weight="fill" /> {busy === "publish" ? "Отправляем…" : instant ? "Опубликовать" : "На проверку"}
        </button>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] content-start lg:grid-cols-[270px_minmax(0,1fr)] lg:content-stretch xl:grid-cols-[270px_minmax(0,1fr)_350px]">
        <aside className="paper-scroll border-white/10 bg-[#100c0b]/70 p-3 lg:overflow-y-auto lg:border-r">
          <nav aria-label="Разделы дела" className="paper-scroll flex gap-1 max-lg:overflow-x-auto lg:flex-col">
            <NavItem active={place === "about"} problem={unfinished("about")} icon={<BookOpenText size={19} />} onClick={() => go("about")}>О деле</NavItem>
            <NavItem active={place === "data"} problem={unfinished("data")} icon={<Database size={19} />} onClick={() => go("data")}>Таблицы</NavItem>
            <div className="studio-label mt-4 px-3 max-lg:hidden">Этапы расследования</div>
            {draft.stages.map((s) => (
              <NavItem
                key={s.id}
                active={stage?.id === s.id}
                problem={unfinished({ stageId: s.id }) || verdict(s, runs[s.id])?.ok === false}
                icon={<span className="block w-[19px] text-center font-bold tabular-nums">{s.position}</span>}
                onClick={() => go({ stageId: s.id })}
              >
                {s.title || "Без названия"}
              </NavItem>
            ))}
            <button type="button" onClick={addStage} className="btn-ghost shrink-0 lg:mt-1 lg:w-full"><Plus size={16} weight="bold" /> Добавить этап</button>
          </nav>
          <div className="mt-6 border-t border-white/10 px-1 pt-4 max-lg:hidden">{checklist}</div>
        </aside>

        <main id="studio-editor" className="paper-scroll lg:overflow-y-auto">
          <div className="mx-auto grid max-w-[1100px] grid-cols-[minmax(0,1fr)] gap-4 p-3 sm:p-5">
            {draft.reviewNote && (
              <section className="rounded-xl border border-gold/50 bg-gold/10 p-4">
                <h2 className="font-bold">Админ вернул дело</h2>
                <p className="mt-1 whitespace-pre-line break-words text-[15px]">{draft.reviewNote}</p>
              </section>
            )}
            {place === "about" && <AboutSection store={store} coverUrl={coverUrl} onCover={() => setCoverKey((k) => k + 1)} />}
            {place === "data" && <DataSection store={store} datasets={datasets} />}
            {stage && (
              <StageSection
                key={stage.id}
                stage={stage}
                total={draft.stages.length}
                store={store}
                schema={schema}
                run={runs[stage.id]}
                onRun={() => run(stage.id, stage.referenceSql)}
                onDeleted={() => go("about")}
              />
            )}
            {typeof place === "object" && !stage && <p className="panel p-6 text-center text-ink-soft">Этого этапа больше нет. Выберите другой раздел.</p>}
            <div className="panel p-4 lg:hidden">{checklist}</div>
          </div>
        </main>

        <aside className="panel paper-scroll !rounded-none !border-y-0 !border-r-0 p-4 max-xl:hidden xl:overflow-y-auto">{sidePanel}</aside>
      </div>

      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title="Предпросмотр">{sidePanel}</Modal>
      <Toast toast={toast} />
    </div>
  );
}

function NavItem({ active, problem, icon, onClick, children }: { active: boolean; problem: boolean; icon: ReactNode; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[14.5px] max-lg:max-w-[220px] lg:w-full ${
        active ? "bg-red/20 font-semibold text-white shadow-[inset_0_0_0_1px_rgba(224,49,43,.6)]" : "text-[#f4ead8]/80 hover:bg-white/5 hover:text-white"
      }`}
    >
      <span className="shrink-0">{icon}</span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {problem ? (
        <Circle size={15} className="shrink-0 text-[#f4ead8]/35" aria-label="Не закончено" />
      ) : (
        <CheckCircle size={17} weight="fill" className="shrink-0 text-green" aria-label="Заполнено" />
      )}
    </button>
  );
}

function Checklist({ issues, checked, onGo, onAddStage }: { issues: DraftIssue[]; checked: boolean; onGo: (place: Place) => void; onAddStage: () => void }) {
  return (
    <section>
      <h2 className="studio-label">До публикации</h2>
      {issues.length ? (
        <ul className="grid gap-1">
          {issues.map(({ where, message }, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => (where === "stages" ? onAddStage() : onGo(where))}
                className="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-[13px] leading-snug text-[#f4ead8]/85 hover:bg-white/5"
              >
                <WarningCircle size={16} weight="fill" className="mt-px shrink-0 text-gold" /> <span className="min-w-0 break-words">{message}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex items-start gap-2 px-2 text-[13px] leading-snug text-[#f4ead8]/85">
          <CheckCircle size={16} weight="fill" className="mt-px shrink-0 text-green" />
          {checked ? "Решения проверены, можно публиковать" : "Всё заполнено. «Проверить» выполнит решения всех этапов"}
        </p>
      )}
    </section>
  );
}

function SaveStatus({ state, error, onRetry }: { state: SaveState; error: string; onRetry: () => void }) {
  if (state === "error") {
    return (
      <button type="button" onClick={onRetry} role="alert" title={`${error} Нажмите, чтобы повторить`} className="flex max-w-full items-center gap-1.5 text-left text-[12.5px] text-[#ff6a5f]">
        <CloudSlash size={15} className="shrink-0" /> <span className="truncate">{error}</span>
      </button>
    );
  }
  return (
    <span role="status" className="flex items-center gap-1.5 text-[12.5px] text-[#f4ead8]/55">
      {state === "saved" ? <><CloudCheck size={15} /> Черновик сохранён</> : <><SpinnerGap size={15} className="animate-spin" /> Сохраняем…</>}
    </span>
  );
}
