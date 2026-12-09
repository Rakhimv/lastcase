import { parse } from "csv-parse/sync";
import { sqlName, type ImportedTable } from "@lastcase/shared";

export function parseTable(name: string, csv: string, delimiter: string): ImportedTable {
  if (!sqlName.test(name) || name.startsWith("pg_")) throw new Error("Введите SQL-имя таблицы: латинские строчные буквы, цифры и подчёркивание, начиная с буквы. Префикс pg_ зарезервирован.");
  if (![",", ";"].includes(delimiter)) throw new Error("Выберите разделитель.");
  if (csv.includes("\0")) throw new Error("Файл должен содержать текст в UTF-8.");
  let records: string[][];
  try {
    records = parse(csv, { bom: true, delimiter, skip_empty_lines: true });
  } catch {
    throw new Error("Проверьте разделитель, кавычки и количество столбцов в каждой строке.");
  }
  const names = records.shift()?.map(value => value.trim().toLowerCase());
  if (!names?.length || names.length > 32 || names.some(key => !sqlName.test(key)) || new Set(names).size !== names.length) {
    throw new Error("В первой строке укажите до 32 разных имён столбцов латиницей, начиная с буквы.");
  }
  if (records.length > 10000) throw new Error("В одной таблице допускается до 10 000 строк.");
  const rows = records.map(row => row.map(value => value === "" ? null : value));
  return {
    name, rows,
    columns: names.map((key, i) => {
      const values = rows.map(row => row[i]).filter(value => value !== null);
      const numeric = values.length > 0 && values.every(value => value.length <= 100 && /^-?(0|[1-9]\d*)(\.\d+)?$/.test(value));
      return { name: key, type: numeric ? "numeric" : "text" };
    }),
  };
}
