import type { EvidenceIcon, ImportedTable, SchemaTable } from "@lastcase/shared";

// Общие типы черновика: их используют и сервер, и студия в браузере

export type DraftStage = {
  id: string;
  position: number;
  title: string;
  question: string;
  answer: string;
  referenceSql: string;
  hints: string[];
  evidenceTitle: string;
  evidenceDescription: string;
  evidenceIcon: EvidenceIcon | null;
  evidenceImage: string | null;
};

export type StagePatch = Partial<Omit<DraftStage, "id" | "position">>;
export type CasePatch = { title?: string; brief?: string; datasetSlug?: string | null };

export type CaseStatus = "draft" | "review" | "published";

export type Draft = {
  id: string;
  title: string;
  brief: string;
  /** review — ждёт проверки админа, править нельзя */
  status: CaseStatus;
  /** Почему админ вернул дело, пусто — не возвращал */
  reviewNote: string;
  /** Меняется при каждой правке */
  version: string;
  hasCover: boolean;
  /** Готовый набор таблиц; не учитывается, если у дела есть свои */
  datasetSlug: string | null;
  tables: ImportedTable[];
  stages: DraftStage[];
};

export type Dataset = { slug: string; title: string; schema: SchemaTable[] };

/** Где исправлять: раздел студии или id этапа */
export type DraftIssue = { where: "about" | "data" | "stages" | { stageId: string }; message: string };

/** Чего не хватает до публикации. Запросы здесь не выполняются — только заполненность */
export function findIssues(draft: Draft): DraftIssue[] {
  const issues: DraftIssue[] = [];
  if (!draft.title.trim()) issues.push({ where: "about", message: "Введите название дела" });
  if (!draft.brief.trim()) issues.push({ where: "about", message: "Напишите фабулу" });
  if (!draft.tables.length && !draft.datasetSlug) issues.push({ where: "data", message: "Добавьте таблицы или выберите готовый набор" });
  if (!draft.stages.length) issues.push({ where: "stages", message: "Добавьте хотя бы один этап" });
  for (const stage of draft.stages) {
    const missing = [
      !stage.question.trim() && "вопрос",
      !stage.referenceSql.trim() && "SQL-решение",
      !stage.answer.trim() && "ответ",
      !stage.evidenceTitle.trim() && "название улики",
    ].filter(Boolean);
    if (missing.length) issues.push({ where: { stageId: stage.id }, message: `Этап ${stage.position}: не хватает — ${missing.join(", ")}` });
    if (stage.evidenceImage && !/^(?:https?:\/\/|\/(?!\/))/i.test(stage.evidenceImage)) {
      issues.push({ where: { stageId: stage.id }, message: `Этап ${stage.position}: картинка улики — это ссылка http(s) или путь от корня сайта` });
    }
  }
  return issues;
}
