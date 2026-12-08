"use server";

import sharp from "sharp";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isCorrectAnswer, type CaseStage } from "@lastcase/shared";
import { getCurrentUser } from "@/lib/auth-session";
import { getCase } from "@/lib/cases";
import { getMetaPool } from "@/lib/meta-db";
import { runQuery } from "@/app/(game)/case/[slug]/actions";

async function currentAuthor() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user.role === "author" || user.role === "admin" ? user : null;
}

export async function saveCover(id: string, _previous: string, form: FormData) {
  const user = await currentAuthor();
  if (!user) return "Для загрузки нужна роль автора.";
  const file = form.get("cover");
  if (!(file instanceof File) || !file.size) return "Выберите изображение.";
  if (file.size > 5 * 1024 * 1024) return "Размер файла должен быть до 5 МБ.";
  let cover: Buffer;
  try {
    const image = sharp(await file.arrayBuffer(), { limitInputPixels: 40_000_000 });
    const { format } = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(format ?? "")) return "Выберите PNG, JPEG или WebP.";
    cover = await image.rotate().resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 }).toBuffer();
  } catch {
    return "Не удалось прочитать изображение. Выберите другой файл.";
  }
  const result = await getMetaPool().query(
    "UPDATE cases SET cover_webp = $1 WHERE id = $2 AND author_id = $3 AND status = 'draft'",
    [cover, id, user.id],
  );
  if (!result.rowCount) return "Черновик недоступен.";
  revalidatePath(`/author/cases/${id}`);
  return "Обложка сохранена.";
}

// Один снимок содержит ровно те этапы и подсказки, которые прошли проверку.
const stageSnapshot = `SELECT jsonb_agg(jsonb_build_object(
    'id', s.position, 'title', s.title, 'question', s.question, 'check', s.check_type,
    'answer', s.answer, 'referenceSql', s.reference_sql,
    'hints', ARRAY(SELECT h.body FROM hints h WHERE h.stage_id = s.id ORDER BY h.position),
    'evidence', jsonb_strip_nulls(jsonb_build_object(
      'title', s.evidence_title, 'description', s.evidence_description,
      'icon', s.evidence_icon, 'image', s.evidence_image))
  ) ORDER BY s.position) FROM stages s WHERE s.case_id = c.id`;

export async function publishCase(id: string, _previous: string, form: FormData) {
  const user = await currentAuthor();
  if (!user) return "Для публикации нужна роль автора.";
  const slug = form.get("dataset");
  if (typeof slug !== "string" || !getCase(slug)) return "Выберите набор SQL-данных.";
  const pool = getMetaPool();
  const { rows: [draft] } = await pool.query<{ brief: string; stages: CaseStage[] | null }>(
    `SELECT brief, (${stageSnapshot}) AS stages FROM cases c
     WHERE c.id = $1 AND c.author_id = $2 AND c.status = 'draft'`, [id, user.id],
  );
  if (!draft) return "Черновик недоступен.";
  if (!draft.brief.trim()) return "Сохраните фабулу перед публикацией.";
  if (!draft.stages?.length) return "Добавьте хотя бы один этап.";
  for (const stage of draft.stages) {
    if (stage.evidence.image && !/^(?:https?:\/\/|\/(?!\/))/i.test(stage.evidence.image)) {
      return `Этап «${stage.title}»: укажите для изображения улики ссылку HTTP(S) или путь от корня сайта.`;
    }
    if (!stage.question.trim() || !stage.answer.trim() || !stage.referenceSql.trim()) {
      return `Этап «${stage.title}»: сохраните вопрос, ответ и эталонный SQL-запрос.`;
    }
    const result = await runQuery(slug, stage.referenceSql);
    if (result.error) return `Этап «${stage.title}»: ${result.error.message}`;
    const value = result.rows[0]?.[0];
    if (result.rowCount !== 1 || value == null || !isCorrectAnswer(stage, String(value))) {
      return `Этап «${stage.title}»: запрос должен вернуть одну строку с ответом в первом столбце.`;
    }
  }
  const saved = await pool.query(
    `UPDATE cases c SET status = 'published', dataset_slug = $3, published_stages = $4::jsonb
     WHERE c.id = $1 AND c.author_id = $2 AND c.status = 'draft'
       AND c.brief = $5 AND (${stageSnapshot}) = $4::jsonb`,
    [id, user.id, slug, JSON.stringify(draft.stages), draft.brief],
  );
  if (!saved.rowCount) return "Черновик изменился. Обновите страницу и повторите публикацию.";
  revalidatePath("/profile");
  revalidatePath("/cases");
  revalidatePath(`/case/${id}`);
  redirect(`/case/${id}`);
}
