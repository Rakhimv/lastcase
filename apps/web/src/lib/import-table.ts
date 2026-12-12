import { parse } from "csv-parse/sync";
import type { ImportedTable } from "@lastcase/shared";
import { isSqlName, toSqlName } from "./sql-name";

const MAX_COLUMNS = 32;
const MAX_ROWS = 10_000;

/** Собирает таблицу дела: проверяет имена и размеры, сам определяет тип столбцов */
export function buildTable(name: string, columns: string[], rows: (string | null)[][]): ImportedTable {
  if (!isSqlName(name)) {
    throw new Error("Имя таблицы: латинские строчные буквы, цифры и подчёркивание, начиная с буквы. Префикс pg_ зарезервирован.");
  }
  if (!columns.length || columns.length > MAX_COLUMNS) throw new Error(`В таблице должно быть от 1 до ${MAX_COLUMNS} столбцов.`);
  const wrong = columns.find((column) => !isSqlName(column));
  if (wrong !== undefined) throw new Error(`Столбец «${wrong}»: нужны латинские строчные буквы, цифры и подчёркивание, начиная с буквы.`);
  if (new Set(columns).size !== columns.length) throw new Error("Имена столбцов не должны повторяться.");
  if (rows.length > MAX_ROWS) throw new Error("В одной таблице допускается до 10 000 строк.");
  if (rows.some((row) => row.length !== columns.length)) throw new Error("Во всех строках должно быть столько же значений, сколько столбцов.");

  const cells = rows.map((row) => row.map((value) => (value === "" ? null : value)));
  if (cells.some((row) => row.some((value) => value?.includes("\0")))) throw new Error("В данных есть недопустимые символы.");
  return {
    name,
    rows: cells,
    columns: columns.map((column, i) => {
      const values = cells.map((row) => row[i]).filter((value) => value !== null);
      const numeric = values.length > 0 && values.every((value) => value.length <= 100 && /^-?(0|[1-9]\d*)(\.\d+)?$/.test(value));
      return { name: column, type: numeric ? "numeric" : "text" };
    }),
  };
}

/** Разделитель угадываем по строке заголовков: запятая, точка с запятой или табуляция (копия из Excel) */
function guessDelimiter(csv: string): string {
  const header = csv.slice(0, (csv + "\n").indexOf("\n"));
  return [",", ";", "\t"].reduce((best, d) => (header.split(d).length > header.split(best).length ? d : best));
}

export function parseTable(name: string, csv: string): ImportedTable {
  let records: string[][];
  try {
    records = parse(csv, { bom: true, delimiter: guessDelimiter(csv), skip_empty_lines: true });
  } catch {
    throw new Error("Не удалось разобрать таблицу. Проверьте кавычки и количество столбцов в каждой строке.");
  }
  const header = records.shift();
  if (!header) throw new Error("Таблица пустая.");
  const used = new Set<string>();
  const columns = header.map((title, i) => {
    let column = toSqlName(title, `col_${i + 1}`);
    if (used.has(column)) column = `${column.slice(0, 58)}_${i + 1}`;
    used.add(column);
    return column;
  });
  return buildTable(name, columns, records);
}
