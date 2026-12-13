import { headers } from "next/headers";

/**
 * Лимит попыток в памяти процесса: сайт работает одним контейнером.
 * Если контейнеров станет больше — перенести в мета-БД.
 */
type Bucket = { count: number; resetAt: number };

const store = globalThis as typeof globalThis & { __lcLimits?: Map<string, Bucket> };
const buckets = (store.__lcLimits ??= new Map());

/** Занимает попытку. 0 — можно, иначе через сколько минут попробовать снова */
export function takeAttempt(key: string, max: number, minutes: number): number {
  const now = Date.now();
  if (buckets.size > 10_000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + minutes * 60_000 };
    buckets.set(key, bucket);
  }
  if (bucket.count >= max) return Math.ceil((bucket.resetAt - now) / 60_000);
  bucket.count += 1;
  return 0;
}

/** Возвращает попытку: удачный вход не должен расходовать лимит */
export function returnAttempt(key: string): void {
  const bucket = buckets.get(key);
  if (bucket && bucket.count > 0) bucket.count -= 1;
}

/** Caddy ставит X-Forwarded-For сам и не верит тому, что прислал клиент */
export async function clientIp(): Promise<string> {
  const forwarded = (await headers()).get("x-forwarded-for");
  return forwarded?.split(",").at(-1)?.trim() || "unknown";
}

export const tooMany = (minutes: number) => `Слишком много попыток. Попробуйте через ${minutes} мин.`;
