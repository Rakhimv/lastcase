export interface ImportedTable {
  name: string;
  columns: { name: string; type: "numeric" | "text" }[];
  rows: (string | null)[][];
}

export const MAX_DATASET_BYTES = 512 * 1024;
export const sqlName = /^[a-z][a-z0-9_]{0,62}$/;

/** Bind cell values separately from SQL. Only validated identifiers and types enter the query. */
export function withImportedTables(sql: string, tables: ImportedTable[]) {
  const values: string[] = [];
  const relations = tables.map(table => {
    if (!sqlName.test(table.name) || table.name.startsWith("pg_")) throw new Error("Некорректное имя таблицы");
    const columns = table.columns.map((column, index) => {
      if (!sqlName.test(column.name) || !["text", "numeric"].includes(column.type)) {
        throw new Error("Некорректный столбец");
      }
      return `(cell ->> ${index})::${column.type} AS "${column.name}"`;
    });
    const parameter = values.push(JSON.stringify(table.rows));
    return `"${table.name}" AS (SELECT ${columns.join(", ")} FROM pg_catalog.jsonb_array_elements($${parameter}::jsonb) AS r(cell))`;
  });
  return { text: `WITH ${relations.join(", ")} SELECT * FROM (\n${sql}\n) AS case_result`, values };
}
