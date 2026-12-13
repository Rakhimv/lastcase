import { sqlName } from "@lastcase/shared";

const LETTERS: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m",
  н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch",
  ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

/** «Дата приёма» -> data_priema: чтобы таблица из Excel не падала из-за русских заголовков */
export function toSqlName(text: string, fallback: string): string {
  const name = text
    .trim()
    .toLowerCase()
    .replace(/[а-яё]/g, (letter) => LETTERS[letter])
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^[_0-9]+|_+$/g, "")
    .slice(0, 63);
  return isSqlName(name) ? name : fallback;
}

export function isSqlName(name: string): boolean {
  return sqlName.test(name) && !name.startsWith("pg_");
}
