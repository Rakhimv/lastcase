/**
 * Формат кейса: cases/<slug>/case.json
 * Поля с пометкой SECRET никогда не уходят на клиент и в БД кейсов.
 */

export type Difficulty = 1 | 2 | 3 | 4 | 5;

export type SqlTopic =
  | "SELECT"
  | "WHERE"
  | "ORDER BY"
  | "LIKE"
  | "JOIN"
  | "GROUP BY"
  | "HAVING"
  | "SUBQUERY"
  | "DATES"
  | "CTE"
  | "WINDOW"
  | "RECURSIVE"
  | "JSONB"
  | "FULLTEXT";

/** value — ответ вводится строкой; resultset — сравнивается результат запроса игрока */
export type StageCheck = "value" | "resultset";

/** Иконка улики, если нет картинки */
export type EvidenceIcon = "badge" | "door" | "chat" | "money" | "report" | "scale" | "crane" | "people";

/** Улика, которую игрок получает за решённый этап */
export interface Evidence {
  title: string;
  description: string;
  /** Картинка улики (URL), необязательно */
  image?: string;
  icon?: EvidenceIcon;
}

export interface SchemaColumn {
  name: string;
  /** Тип Postgres: int, text, timestamptz, ... */
  type: string;
  /** Внешний ключ: "table.column" */
  references?: string;
}

export interface SchemaTable {
  name: string;
  description: string;
  columns: SchemaColumn[];
}

export interface CaseStage {
  id: number;
  /** Короткий заголовок для карточки на доске улик */
  title: string;
  question: string;
  check: StageCheck;
  /** SECRET. Допустимые варианты через «|», сравнение без регистра и кавычек */
  answer: string;
  /** SECRET */
  referenceSql: string;
  /** От лёгкой к почти-ответу, 2–3 штуки */
  hints: string[];
  /** SECRET до решения этапа */
  evidence: Evidence;
}

export interface CaseManifest {
  slug: string;
  title: string;
  /** Номер дела для штампа: CASE #0427 */
  caseNumber: string;
  brief: string;
  /** Короткий тизер для шапки дела, не повторяет бриф */
  tagline: string;
  difficulty: Difficulty;
  topics: SqlTopic[];
  estimatedMinutes: number;
  /** Фото к брифу (URL) */
  coverImage?: string;
  /** Цель дела: «Назовите убийцу», «Найдите заказчика» */
  goal: string;
  /** Схема БД кейса — генерится case-builder'ом из schema.sql */
  schema: SchemaTable[];
  stages: CaseStage[];
}

/** То, что видит игрок: без ответов и эталонных запросов */
export type PublicCaseStage = Omit<CaseStage, "answer" | "referenceSql" | "hints" | "evidence"> & {
  hintCount: number;
};

export type PublicCase = Omit<CaseManifest, "stages"> & {
  stages: PublicCaseStage[];
};

/** Нормализация ответа игрока для сравнения */
export function normalizeAnswer(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[«»"'`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function isCorrectAnswer(stage: Pick<CaseStage, "answer">, input: string): boolean {
  const given = normalizeAnswer(input);
  return given.length > 0 && stage.answer.split("|").some((a) => normalizeAnswer(a) === given);
}

export function toPublicCase(c: CaseManifest): PublicCase {
  return {
    ...c,
    stages: c.stages.map(({ answer: _a, referenceSql: _r, evidence: _e, hints, ...s }) => ({
      ...s,
      hintCount: hints.length,
    })),
  };
}
