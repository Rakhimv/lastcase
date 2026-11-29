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

export interface CaseStage {
  id: number;
  /** Короткий заголовок для карточки на доске улик */
  title: string;
  question: string;
  check: StageCheck;
  /** SECRET */
  answer: string;
  /** SECRET */
  referenceSql: string;
  /** От лёгкой к почти-ответу, 2–3 штуки */
  hints: string[];
}

export interface CaseManifest {
  slug: string;
  title: string;
  /** Номер дела для штампа: CASE #0427 */
  caseNumber: string;
  brief: string;
  difficulty: Difficulty;
  topics: SqlTopic[];
  estimatedMinutes: number;
  stages: CaseStage[];
}

/** То, что видит игрок: без ответов и эталонных запросов */
export type PublicCaseStage = Omit<CaseStage, "answer" | "referenceSql" | "hints"> & {
  hintCount: number;
};

export type PublicCase = Omit<CaseManifest, "stages"> & {
  stages: PublicCaseStage[];
};

export function toPublicCase(c: CaseManifest): PublicCase {
  return {
    ...c,
    stages: c.stages.map(({ answer: _a, referenceSql: _r, hints, ...s }) => ({
      ...s,
      hintCount: hints.length,
    })),
  };
}
