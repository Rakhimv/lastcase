import { Pool } from "pg";

const db = globalThis as typeof globalThis & {
  metaPool?: Pool;
};

export function getMetaPool(): Pool {
  if (db.metaPool) return db.metaPool;

  const password = process.env.META_POSTGRES_PASSWORD;
  if (!password) {
    throw new Error("Не задан META_POSTGRES_PASSWORD в apps/web/.env.local");
  }

  db.metaPool = new Pool({
    host: process.env.META_DB_HOST,
    port: Number(process.env.META_DB_PORT),
    database: process.env.META_DB_NAME,
    user: process.env.META_DB_USER,
    password,
    max: 5,
    connectionTimeoutMillis: 3000,
  });

  return db.metaPool;
}