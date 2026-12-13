import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ImportedTable } from "@lastcase/shared";
import * as drafts from "./case-drafts";
import type { Draft, DraftIssue, StagePatch } from "./draft-types";
import { evidenceIconLabels } from "./evidence-icon-labels";
import { buildTable } from "./import-table";

const INSTRUCTIONS = `LastCase — детективная игра: игрок раскрывает дело SQL-запросами к базе PostgreSQL. Ты помогаешь автору собирать дела.

Как собрать дело:
1. create_case — название и фабула: что случилось, кого подозревают, с чего начать. Не раскрывай виновного.
2. save_table — 3–6 связанных таблиц (люди, пропуска, звонки, платежи…). Добавь достаточно строк и ложных следов, чтобы ответ нельзя было угадать глазами. Либо выбери готовый набор: list_datasets и update_case.
3. add_stage — 3–6 этапов от простого SELECT к JOIN и GROUP BY. Каждый следующий опирается на находку предыдущего, последний называет виновного.
4. run_query — проверяй каждое решение на данных дела.
5. check_case, затем publish_case. Публикуй, только если автор об этом попросил.

Правила этапа:
- reference_sql — один SELECT, который возвращает ровно одну строку, ответ в первом столбце.
- answer — то, что введёт игрок; варианты через «|» (например «Анна Орлова|Орлова»). Регистр, кавычки и ё/е не важны.
- question однозначно говорит, в каком виде нужен ответ. hints — от намёка к почти готовому решению. evidence — улика, которую игрок получает за этап.

Данные: столбцы бывают только numeric и text, тип определяется сам. Даты храни текстом «2026-03-14 21:40» и приводи в запросе: seen_at::timestamp. Имена таблиц и столбцов — латиницей в snake_case.
Тексты для игрока пиши на языке автора.`;

const json = (value: unknown): CallToolResult => ({ content: [{ type: "text", text: JSON.stringify(value, null, 1) }] });

async function answer(work: () => Promise<unknown>): Promise<CallToolResult> {
  try {
    return json(await work());
  } catch (error) {
    const known = error instanceof drafts.DraftError;
    if (!known) console.error(error);
    return { isError: true, content: [{ type: "text", text: known ? error.message : "Внутренняя ошибка LastCase." }] };
  }
}

const caseId = z.uuid().describe("id дела из list_cases или create_case");
const stageId = z.uuid().describe("id этапа из get_case");
const hints = z.array(z.string()).max(5).describe("Подсказки от лёгкой к почти-ответу, 2–3 штуки");
const evidence = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  icon: z.enum(Object.keys(evidenceIconLabels) as [keyof typeof evidenceIconLabels]).optional(),
  image: z.string().optional().describe("Ссылка https на картинку, необязательно"),
}).describe("Улика за решённый этап");

const stageFields = {
  question: z.string().optional().describe("Вопрос игроку"),
  answer: z.string().optional().describe("Верный ответ, варианты через «|»"),
  reference_sql: z.string().optional().describe("SELECT, возвращающий ответ: одна строка, первый столбец"),
  hints: hints.optional(),
  evidence: evidence.optional(),
};

type StageInput = { title?: string; question?: string; answer?: string; reference_sql?: string; hints?: string[]; evidence?: z.infer<typeof evidence> };

const toPatch = (s: StageInput): StagePatch => ({
  title: s.title, question: s.question, answer: s.answer, referenceSql: s.reference_sql, hints: s.hints,
  evidenceTitle: s.evidence?.title, evidenceDescription: s.evidence?.description,
  evidenceIcon: s.evidence?.icon, evidenceImage: s.evidence?.image,
});

/** Дело для ИИ: таблицы только со схемой и примером строк, целиком они не нужны */
function describe(draft: Draft) {
  return {
    id: draft.id, title: draft.title, brief: draft.brief, status: draft.status, admin_note: draft.reviewNote || undefined, has_cover: draft.hasCover,
    dataset: draft.tables.length ? null : draft.datasetSlug,
    tables: draft.tables.map((t) => ({ name: t.name, columns: t.columns, row_count: t.rows.length, sample_rows: t.rows.slice(0, 5) })),
    stages: draft.stages.map((s) => ({
      id: s.id, position: s.position, title: s.title, question: s.question, answer: s.answer, reference_sql: s.referenceSql, hints: s.hints,
      evidence: { title: s.evidenceTitle, description: s.evidenceDescription, icon: s.evidenceIcon, image: s.evidenceImage },
    })),
  };
}

/** MCP-сервер одного автора: userId уже проверен по токену */
export function createMcpServer(userId: string, origin: string): McpServer {
  const server = new McpServer({ name: "lastcase", version: "1.0.0" }, { instructions: INSTRUCTIONS });
  const studio = (id: string) => `${origin}/author/cases/${id}`;

  const issues = (id: string, list: DraftIssue[]) => ({
    ready: list.length === 0, issues: list.map((issue) => issue.message), studio_url: studio(id),
  });

  server.registerTool("list_cases", {
    title: "Мои дела", description: "Список дел автора: черновики, на проверке и опубликованные. reviewNote — почему админ вернул дело", annotations: { readOnlyHint: true },
  }, () => answer(() => drafts.listOwnCases(userId)));

  server.registerTool("get_case", {
    title: "Открыть дело", description: "Дело целиком: фабула, таблицы (схема и примеры строк), этапы с ответами и решениями",
    inputSchema: { case_id: caseId }, annotations: { readOnlyHint: true },
  }, ({ case_id }) => answer(async () => {
    const draft = await drafts.getDraft(userId, case_id);
    if (!draft) throw new drafts.DraftError("Дело не найдено.");
    return { ...describe(draft), studio_url: studio(case_id) };
  }));

  server.registerTool("list_datasets", {
    title: "Готовые наборы", description: "Готовые наборы таблиц и их схемы — если автор не хочет свои данные", annotations: { readOnlyHint: true },
  }, () => answer(async () => drafts.listDatasets()));

  server.registerTool("create_case", {
    title: "Создать дело", description: "Создаёт черновик дела",
    inputSchema: { title: z.string(), brief: z.string().optional().describe("Фабула: вводная для игрока") },
    annotations: { destructiveHint: false },
  }, ({ title, brief }) => answer(async () => {
    const id = await drafts.createCase(userId, title);
    if (brief) await drafts.updateCase(userId, id, { brief });
    return { case_id: id, studio_url: studio(id) };
  }));

  server.registerTool("update_case", {
    title: "Изменить дело", description: "Меняет название, фабулу или готовый набор таблиц. Непереданные поля не трогает",
    inputSchema: {
      case_id: caseId, title: z.string().optional(), brief: z.string().optional(),
      dataset: z.string().nullable().optional().describe("slug из list_datasets; действует, пока у дела нет своих таблиц"),
    },
  }, ({ case_id, title, brief, dataset }) => answer(async () => {
    await drafts.updateCase(userId, case_id, { title, brief, datasetSlug: dataset });
    return { saved: true };
  }));

  server.registerTool("save_table", {
    title: "Сохранить таблицу", description: "Создаёт таблицу дела или полностью заменяет таблицу с тем же именем. До 12 таблиц, 512 КиБ на дело",
    inputSchema: {
      case_id: caseId,
      name: z.string().describe("snake_case латиницей, например access_log"),
      columns: z.array(z.string()).describe("Имена столбцов в snake_case"),
      rows: z.array(z.array(z.union([z.string(), z.number(), z.boolean(), z.null()]))).describe("Строки; значения в порядке columns"),
    },
  }, ({ case_id, name, columns, rows }) => answer(async () => {
    let table: ImportedTable;
    try {
      table = buildTable(name, columns, rows.map((row) => row.map((value) => (value === null ? null : String(value)))));
    } catch (error) {
      throw new drafts.DraftError((error as Error).message);
    }
    await drafts.saveTable(userId, case_id, table);
    return { saved: table.name, columns: table.columns, row_count: table.rows.length };
  }));

  server.registerTool("delete_table", {
    title: "Удалить таблицу", description: "Удаляет таблицу из черновика", inputSchema: { case_id: caseId, name: z.string() },
    annotations: { destructiveHint: true },
  }, ({ case_id, name }) => answer(async () => {
    await drafts.deleteTable(userId, case_id, name);
    return { deleted: name };
  }));

  server.registerTool("add_stage", {
    title: "Добавить этап", description: "Добавляет этап расследования в конец дела",
    inputSchema: { case_id: caseId, title: z.string().describe("Короткий заголовок, виден игроку заранее — без спойлеров"), ...stageFields },
    annotations: { destructiveHint: false },
  }, ({ case_id, title, ...fields }) => answer(async () => {
    const { result } = await drafts.addStage(userId, case_id, { ...toPatch(fields), title });
    return { stage_id: result };
  }));

  server.registerTool("update_stage", {
    title: "Изменить этап", description: "Меняет переданные поля этапа, остальные не трогает. hints заменяет список целиком",
    inputSchema: { case_id: caseId, stage_id: stageId, title: z.string().optional(), ...stageFields },
  }, ({ case_id, stage_id, ...fields }) => answer(async () => {
    await drafts.updateStage(userId, case_id, stage_id, toPatch(fields));
    return { saved: true };
  }));

  server.registerTool("delete_stage", {
    title: "Удалить этап", description: "Удаляет этап из черновика", inputSchema: { case_id: caseId, stage_id: stageId },
    annotations: { destructiveHint: true },
  }, ({ case_id, stage_id }) => answer(async () => {
    await drafts.deleteStage(userId, case_id, stage_id);
    return { deleted: true };
  }));

  server.registerTool("reorder_stages", {
    title: "Переставить этапы", description: "Задаёт порядок этапов", inputSchema: { case_id: caseId, stage_ids: z.array(z.uuid()).describe("id всех этапов в новом порядке") },
  }, ({ case_id, stage_ids }) => answer(async () => {
    await drafts.reorderStages(userId, case_id, stage_ids);
    return { saved: true };
  }));

  server.registerTool("run_query", {
    title: "Выполнить SQL", description: "Выполняет SELECT на таблицах дела в песочнице PostgreSQL, как это сделает игрок",
    inputSchema: { case_id: caseId, sql: z.string() }, annotations: { readOnlyHint: true },
  }, ({ case_id, sql }) => answer(async () => {
    const result = await drafts.runQuery(userId, case_id, sql);
    if (result.error) throw new drafts.DraftError(`${result.error.code}: ${result.error.message}`);
    return { columns: result.columns, rows: result.rows.slice(0, 50), row_count: result.rowCount };
  }));

  server.registerTool("check_case", {
    title: "Проверить дело", description: "Проверяет готовность к публикации: всё ли заполнено и сходятся ли решения с ответами",
    inputSchema: { case_id: caseId }, annotations: { readOnlyHint: true },
  }, ({ case_id }) => answer(async () => issues(case_id, await drafts.checkCase(userId, case_id))));

  server.registerTool("publish_case", {
    title: "Опубликовать дело", description: "Проверяет дело и отправляет его админу на проверку: status review. У админа дело сразу выходит в каталог: status published. Вызывай, только если автор попросил опубликовать",
    inputSchema: { case_id: caseId }, annotations: { destructiveHint: false, openWorldHint: true },
  }, ({ case_id }) => answer(async () => {
    const result = await drafts.publishCase(userId, case_id);
    if (result.issues.length) return { status: "draft", ...issues(case_id, result.issues) };
    refresh(case_id);
    return result.status === "published"
      ? { status: "published", play_url: `${origin}/case/${case_id}` }
      : { status: "review", note: "Дело ждёт проверки админа. Игроки увидят его после одобрения.", studio_url: studio(case_id) };
  }));

  server.registerTool("unpublish_case", {
    title: "Снять с публикации", description: "Возвращает опубликованное дело или дело на проверке в черновики: игроки перестанут его видеть, зато его снова можно править",
    inputSchema: { case_id: caseId },
  }, ({ case_id }) => answer(async () => {
    await drafts.unpublishCase(userId, case_id);
    refresh(case_id);
    return { status: "draft", studio_url: studio(case_id) };
  }));

  return server;
}

function refresh(id: string) {
  revalidatePath("/author/cases");
  revalidatePath("/cases");
  revalidatePath(`/case/${id}`);
}
