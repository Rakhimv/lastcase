"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth-session";
import { getMetaPool } from "@/lib/meta-db";
import { revalidatePath } from "next/cache";
import { evidenceIconLabels } from "@/lib/evidence-icon-labels";

export async function createCaseAction(
    _previousMessage: string,
    formData: FormData,
): Promise<string> {
    const user = await getCurrentUser();
    if (!user) redirect("/login");

    if (user.role !== "author" && user.role !== "admin") {
        return "Создавать дела могут только авторы и администраторы.";
    }

    const value = formData.get("title");
    const title = typeof value === "string" ? value.trim() : "";

    if (!title) {
        return "Введите название дела.";
    }

    const result = await getMetaPool().query<{ id: string }>(
        `INSERT INTO cases (author_id, title)
     VALUES ($1, $2)
     RETURNING id`,
        [user.id, title],
    );

    revalidatePath("/profile");
    redirect(`/author/cases/${result.rows[0].id}`);
}

export async function deleteDraftAction(caseId: string): Promise<string> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "author" && user.role !== "admin") {
    return "Для удаления нужна роль автора.";
  }

  const result = await getMetaPool().query(
    `DELETE FROM cases WHERE id = $1 AND author_id = $2 AND status = 'draft'`,
    [caseId, user.id],
  );
  if (result.rowCount !== 1) return "Черновик недоступен для удаления.";

  revalidatePath(`/author/cases/${caseId}`);
  revalidatePath("/profile");
  redirect("/profile");
}

export async function saveCaseTitleAction(
    caseId: string,
    _previousMessage: string,
    formData: FormData,
): Promise<string> {
    const user = await getCurrentUser();
    if (!user) redirect("/login");

    if (user.role !== "author" && user.role !== "admin") {
        return "Для редактирования нужна роль автора.";
    }

    const title = formData.get("title");
    if (typeof title !== "string" || !title.trim()) {
        return "Введите название дела.";
    }

    const result = await getMetaPool().query(
        `UPDATE cases
     SET title = $1
     WHERE id = $2 AND author_id = $3 AND status = 'draft'`,
        [title.trim(), caseId, user.id],
    );

    if (result.rowCount !== 1) {
        return "Черновик недоступен для редактирования.";
    }

    revalidatePath("/profile");
    revalidatePath(`/author/cases/${caseId}`);
    return "Название дела сохранено.";
}

export async function saveCaseBriefAction(
    caseId: string,
    _previousMessage: string,
    formData: FormData,
): Promise<string> {
    const user = await getCurrentUser();
    if (!user) redirect("/login");

    if (user.role !== "author" && user.role !== "admin") {
        return "Для редактирования нужна роль автора.";
    }

    const brief = formData.get("brief");
    if (typeof brief !== "string") {
        return "Не удалось прочитать текст фабулы.";
    }

    const result = await getMetaPool().query(
        `UPDATE cases
     SET brief = $1
     WHERE id = $2 AND author_id = $3 AND status = 'draft'`,
        [brief, caseId, user.id],
    );

    if (result.rowCount !== 1) {
        return "Черновик недоступен для редактирования.";
    }

    revalidatePath(`/author/cases/${caseId}`);
    return "Фабула сохранена.";
}

export async function addStageAction(
  caseId: string,
  _previousMessage: string,
  formData: FormData,
): Promise<string> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (user.role !== "author" && user.role !== "admin") {
    return "Для добавления этапа нужна роль автора.";
  }

  const title = formData.get("title");
  const question = formData.get("question");

  if (typeof title !== "string" || !title.trim()) {
    return "Введите название этапа.";
  }
  if (typeof question !== "string") {
    return "Не удалось прочитать вопрос.";
  }

  const client = await getMetaPool().connect();
  try {
    await client.query("BEGIN");

    const draft = await client.query(
      `SELECT id FROM cases
       WHERE id = $1 AND author_id = $2 AND status = 'draft'
       FOR UPDATE`,
      [caseId, user.id],
    );

    if (draft.rowCount !== 1) {
      await client.query("ROLLBACK");
      return "Черновик недоступен для редактирования.";
    }

    await client.query(
      `INSERT INTO stages (case_id, position, title, question)
       SELECT $1, COALESCE(MAX(position), 0) + 1, $2, $3
       FROM stages
       WHERE case_id = $1`,
      [caseId, title.trim(), question.trim()],
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  revalidatePath(`/author/cases/${caseId}`);
  return "Этап добавлен.";
}

export async function saveStageDetailsAction(
  caseId: string,
  stageId: string,
  _previousMessage: string,
  formData: FormData,
): Promise<string> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (user.role !== "author" && user.role !== "admin") {
    return "Для редактирования нужна роль автора.";
  }

  const title = formData.get("title");
  const question = formData.get("question");

  if (typeof title !== "string" || !title.trim()) {
    return "Введите название этапа.";
  }
  if (typeof question !== "string") {
    return "Не удалось прочитать вопрос.";
  }

  const result = await getMetaPool().query(
    `UPDATE stages AS s
     SET title = $1, question = $2
     FROM cases AS c
     WHERE s.id = $3
       AND s.case_id = c.id
       AND c.id = $4
       AND c.author_id = $5
       AND c.status = 'draft'`,
    [title.trim(), question.trim(), stageId, caseId, user.id],
  );

  if (result.rowCount !== 1) {
    return "Этап недоступен для редактирования.";
  }

  revalidatePath(`/author/cases/${caseId}`);
  return "Этап сохранён.";
}

export async function saveStageSolutionAction(
  caseId: string,
  stageId: string,
  _previousMessage: string,
  formData: FormData,
): Promise<string> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (user.role !== "author" && user.role !== "admin") {
    return "Для редактирования нужна роль автора.";
  }

  const answer = formData.get("answer");
  const referenceSql = formData.get("referenceSql");

  if (typeof answer !== "string" || typeof referenceSql !== "string") {
    return "Не удалось прочитать поля решения.";
  }

  const result = await getMetaPool().query(
    `UPDATE stages AS s
     SET answer = $1, reference_sql = $2
     FROM cases AS c
     WHERE s.id = $3
       AND s.case_id = c.id
       AND c.id = $4
       AND c.author_id = $5
       AND c.status = 'draft'`,
    [answer.trim(), referenceSql.trim(), stageId, caseId, user.id],
  );

  if (result.rowCount !== 1) {
    return "Этап недоступен для редактирования.";
  }

  revalidatePath(`/author/cases/${caseId}`);
  return "Решение сохранено.";
}

export async function addHintAction(
  caseId: string,
  stageId: string,
  _previousMessage: string,
  formData: FormData,
): Promise<string> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (user.role !== "author" && user.role !== "admin") {
    return "Для добавления подсказки нужна роль автора.";
  }

  const body = formData.get("body");
  if (typeof body !== "string" || !body.trim()) {
    return "Введите текст подсказки.";
  }

  const client = await getMetaPool().connect();
  try {
    await client.query("BEGIN");

    const stage = await client.query(
      `SELECT s.id
       FROM stages AS s
       JOIN cases AS c ON c.id = s.case_id
       WHERE s.id = $1 AND c.id = $2
         AND c.author_id = $3 AND c.status = 'draft'
       FOR UPDATE OF c, s`,
      [stageId, caseId, user.id],
    );

    if (stage.rowCount !== 1) {
      await client.query("ROLLBACK");
      return "Этап недоступен для редактирования.";
    }

    await client.query(
      `INSERT INTO hints (stage_id, position, body)
       SELECT $1, COALESCE(MAX(position), 0) + 1, $2
       FROM hints
       WHERE stage_id = $1`,
      [stageId, body.trim()],
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  revalidatePath(`/author/cases/${caseId}`);
  return "Подсказка добавлена.";
}

export async function saveStageEvidenceAction(
  caseId: string,
  stageId: string,
  _previousMessage: string,
  formData: FormData,
): Promise<string> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (user.role !== "author" && user.role !== "admin") {
    return "Для редактирования нужна роль автора.";
  }

  const title = formData.get("title");
  const description = formData.get("description");
  const icon = formData.get("icon");
  const image = formData.get("image");

  if (
    typeof title !== "string" ||
    typeof description !== "string" ||
    typeof icon !== "string" ||
    typeof image !== "string"
  ) {
    return "Не удалось прочитать поля улики.";
  }

  if (icon && !Object.prototype.hasOwnProperty.call(evidenceIconLabels, icon)) {
    return "Выберите иконку из списка.";
  }

  const result = await getMetaPool().query(
    `UPDATE stages AS s
     SET evidence_title = $1,
         evidence_description = $2,
         evidence_icon = $3,
         evidence_image = $4
     FROM cases AS c
     WHERE s.id = $5 AND s.case_id = c.id
       AND c.id = $6 AND c.author_id = $7 AND c.status = 'draft'`,
    [
      title.trim(), description.trim(), icon || null, image.trim() || null,
      stageId, caseId, user.id,
    ],
  );

  if (result.rowCount !== 1) {
    return "Этап недоступен для редактирования.";
  }

  revalidatePath(`/author/cases/${caseId}`);
  return "Улика сохранена.";
}
