import type { CaseManifest, CaseStage, SchemaTable } from "@lastcase/shared";
import { getCase, type CaseCard } from "./cases";
import { getMetaPool } from "./meta-db";

export const caseIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type PublishedRow = {
  id: string;
  title: string;
  brief: string;
  cover_version: string | null;
  dataset_slug: string;
  stage_count: number;
};

const cardColumns = `id, title, brief, CASE WHEN cover_webp IS NOT NULL THEN xmin::text END AS cover_version,
  dataset_slug, jsonb_array_length(published_stages) AS stage_count`;

const customDefaults = { difficulty: 3, topics: ["SELECT"], estimatedMinutes: 15 } as const;

function publishedCard(row: PublishedRow, dataset?: CaseManifest): CaseCard {
  return {
    slug: row.id,
    caseNumber: row.id.slice(0, 8).toUpperCase(),
    title: row.title,
    brief: row.brief,
    tagline: row.brief,
    coverImage: row.cover_version ? `/covers/${row.id}?v=${row.cover_version}` : undefined,
    difficulty: dataset?.difficulty ?? customDefaults.difficulty,
    topics: dataset?.topics ?? [...customDefaults.topics],
    estimatedMinutes: dataset?.estimatedMinutes ?? customDefaults.estimatedMinutes,
    stageCount: row.stage_count,
  };
}

export async function getPublishedCards(): Promise<CaseCard[]> {
  if (!process.env.META_POSTGRES_PASSWORD) return [];
  const { rows } = await getMetaPool().query<PublishedRow>(
    `SELECT ${cardColumns} FROM cases WHERE status = 'published'
     AND published_stages IS NOT NULL ORDER BY created_at DESC, id`,
  );
  return rows.flatMap(row => {
    const dataset = getCase(row.dataset_slug);
    return dataset || row.dataset_slug === "custom" ? [publishedCard(row, dataset)] : [];
  });
}

export async function getPlayableCase(slug: string) {
  const builtIn = getCase(slug);
  if (builtIn) return { manifest: builtIn, datasetSlug: slug };
  if (!caseIdPattern.test(slug) || !process.env.META_POSTGRES_PASSWORD) return;

  const { rows: [row] } = await getMetaPool().query<PublishedRow & { published_stages: CaseStage[]; custom_schema: SchemaTable[] }>(
    `SELECT ${cardColumns}, published_stages,
       (SELECT jsonb_agg(jsonb_build_object('name', key, 'columns', value->'columns', 'description', '') ORDER BY key)
        FROM jsonb_each(custom_tables)) AS custom_schema FROM cases
     WHERE id = $1 AND status = 'published' AND published_stages IS NOT NULL`, [slug],
  );
  if (!row) return;
  const dataset = getCase(row.dataset_slug);
  if (!dataset && row.dataset_slug !== "custom") return;
  const manifest: CaseManifest = {
    ...publishedCard(row, dataset),
    schema: dataset?.schema ?? row.custom_schema,
    goal: row.published_stages[row.published_stages.length - 1].question,
    stages: row.published_stages,
  };
  return { manifest, datasetSlug: dataset?.slug ?? row.id };
}
