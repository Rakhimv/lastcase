import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { CaseManifest } from "@lastcase/shared";

/**
 * Кейсы из папки cases/<slug>/case.json. Только для сервера: внутри ответы и подсказки,
 * наружу отдаём через toPublicCase() / toCaseCard().
 * Новый кейс = новая папка с case.json и seed.sql, код трогать не нужно.
 * TODO: когда появится мета-БД, читать опубликованные кейсы из неё.
 */
const CASES_DIR = path.join(process.cwd(), "..", "..", "cases");
const SLUG = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/;

function parseCase(slug: string): CaseManifest {
  const file = path.join(CASES_DIR, slug, "case.json");
  const fail = (why: string): never => {
    throw new Error(`cases/${slug}/case.json: ${why}`);
  };

  const c = JSON.parse(readFileSync(file, "utf8")) as CaseManifest;
  if (c.slug !== slug) fail(`slug «${c.slug}» не совпадает с именем папки`);
  for (const key of ["title", "caseNumber", "brief", "tagline", "goal"] as const) {
    if (typeof c[key] !== "string" || !c[key]) fail(`нет поля ${key}`);
  }
  if (![1, 2, 3, 4, 5].includes(c.difficulty)) fail("difficulty должен быть от 1 до 5");
  if (!Array.isArray(c.topics) || !Array.isArray(c.schema)) fail("нет topics или schema");
  if (!Array.isArray(c.stages) || c.stages.length === 0) fail("нет этапов");
  if (new Set(c.stages.map((s) => s.id)).size !== c.stages.length) fail("id этапов повторяются");
  for (const s of c.stages) {
    if (!s.question || !s.answer || !Array.isArray(s.hints) || !s.evidence) fail(`этап ${s.id} заполнен не до конца`);
  }
  return c;
}

let cache: CaseManifest[] | null = null;

export function getCases(): CaseManifest[] {
  // в dev читаем каждый раз, чтобы правки case.json были видны сразу
  if (cache && process.env.NODE_ENV === "production") return cache;
  cache = readdirSync(CASES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && SLUG.test(d.name) && existsSync(path.join(CASES_DIR, d.name, "case.json")))
    .map((d) => parseCase(d.name))
    .sort((a, b) => Number(a.caseNumber) - Number(b.caseNumber));
  return cache;
}

export function getCase(slug: string): CaseManifest | undefined {
  return getCases().find((c) => c.slug === slug);
}

/** Данные карточки каталога: без ответов, схемы и текста этапов */
export type CaseCard = Pick<
  CaseManifest,
  "slug" | "caseNumber" | "title" | "brief" | "tagline" | "difficulty" | "topics" | "estimatedMinutes" | "coverImage"
> & { stageCount: number };

export function toCaseCard(c: CaseManifest): CaseCard {
  const { slug, caseNumber, title, brief, tagline, difficulty, topics, estimatedMinutes, coverImage } = c;
  return { slug, caseNumber, title, brief, tagline, difficulty, topics, estimatedMinutes, coverImage, stageCount: c.stages.length };
}
