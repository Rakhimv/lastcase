import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseEnv } from 'node:util'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const dir = new URL('../../../db/meta/migrations/', import.meta.url)

export function readMigrations() {
  return readdirSync(dir).filter(f => f.endsWith('.sql')).sort().map((file, i) => {
    if (!/^\d{3}_[a-z0-9_]+\.sql$/.test(file) || Number(file.slice(0, 3)) !== i + 1)
      throw Error('Нарушена нумерация миграций: ' + file)
    const source = readFileSync(new URL(file, dir), 'utf8').replace(/\r\n/g, '\n').trim()
    // Старые файлы рассчитаны на ручной запуск. Транзакцией теперь управляет скрипт.
    const sql = source.replace(/^BEGIN;\s*([\s\S]*?)\s*COMMIT;$/i, '$1')
    if (!sql || /(?:^|;)\s*(?:--[^\n]*\n\s*)*(?:BEGIN|START TRANSACTION|COMMIT|END|ROLLBACK)\s*;/im.test(sql))
      throw Error('Проверьте границы транзакции: ' + file)
    return { file, sql, hash: createHash('sha256').update(source).digest('hex') }
  })
}

// Сопоставляем имена, типы, обязательность и значения по умолчанию.
// Сравнение выполняется на том же сервере, в пределах одной транзакции.
async function columns(db, schema) {
  const result = await db.query(
    `SELECT table_name, column_name, udt_name, is_nullable, column_default
     FROM information_schema.columns WHERE table_schema = $1
     ORDER BY table_name COLLATE "C", column_name COLLATE "C"`, [schema])
  return JSON.stringify(result.rows)
}

async function detectLegacy(db, migrations, existing) {
  if (existing === '[]') return 0
  // Только исторические миграции 001–011, до появления журнала.
  await db.query('SAVEPOINT legacy_probe')
  await db.query('CREATE SCHEMA lastcase_probe')
  await db.query('SET LOCAL search_path = lastcase_probe')
  for (const [index, migration] of migrations.slice(0, 11).entries()) {
    await db.exec(migration.sql)
    if (existing === await columns(db, 'lastcase_probe')) {
      await db.query('ROLLBACK TO SAVEPOINT legacy_probe')
      return index + 1
    }
  }
  throw Error('Столбцы public не соответствуют версиям 001–011. Проверьте схему вручную.')
}

async function readHistory(db, migrations) {
  const { rows } = await db.query('SELECT file, hash FROM lastcase_admin.migrations ORDER BY file')
  for (const [i, row] of rows.entries()) {
    if (row.file !== migrations[i]?.file || row.hash !== migrations[i].hash)
      throw Error('Отсутствует или изменена ранее применённая миграция: ' + row.file)
  }
  return rows.length
}

export async function migrationStatus(db, migrations = readMigrations()) {
  let count = 0
  let existing
  await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
  try {
    const { rows } = await db.query("SELECT to_regclass('lastcase_admin.migrations') IS NOT NULL AS present")
    if (rows[0].present) count = await readHistory(db, migrations)
    if (!count) existing = await columns(db, 'public')
  } finally {
    await db.query('ROLLBACK')
  }

  // При отсутствии журнала воспроизводим старые версии только в памяти.
  const inferred = Boolean(existing && existing !== '[]')
  if (inferred) {
    const { PGlite } = await import('@electric-sql/pglite')
    const probe = new PGlite()
    try {
      await probe.query('BEGIN')
      count = await detectLegacy(probe, migrations, existing)
    } finally {
      await probe.close()
    }
  }
  return { inferred, applied: migrations.slice(0, count).map(m => m.file),
    pending: migrations.slice(count).map(m => m.file) }
}

export async function migrate(db, { promote = false, migrations = readMigrations() } = {}) {
  await db.query('BEGIN')
  try {
    await db.query("SET LOCAL lock_timeout = '5s'")
    await db.query('SET LOCAL search_path = public')
    await db.query('SELECT pg_advisory_xact_lock(42421, 5434)')
    await db.query('CREATE SCHEMA IF NOT EXISTS lastcase_admin')
    await db.query(`CREATE TABLE IF NOT EXISTS lastcase_admin.migrations (
      file text PRIMARY KEY, hash text NOT NULL, recorded_at timestamptz NOT NULL DEFAULT now()
    )`)
    const recorded = await readHistory(db, migrations)
    const baseline = recorded || await detectLegacy(db, migrations, await columns(db, 'public'))
    const applied = []
    for (const [i, step] of migrations.entries()) {
      if (i < recorded) continue
      if (i >= baseline) {
        if (step.file === '011_admin.sql' && !promote) {
          await db.query('LOCK TABLE public.users IN SHARE ROW EXCLUSIVE MODE')
          const result = await db.query("SELECT count(*) AS n FROM public.users WHERE role = 'player'")
          const total = Number(result.rows[0].n)
          if (total) throw Error(`011 изменит роль player на author у ${total} пользователей. Для подтверждения: pnpm db:migrate --promote-players`)
        }
        await db.exec(step.sql)
        applied.push(step.file)
      }
      await db.query('INSERT INTO lastcase_admin.migrations (file, hash) VALUES ($1, $2)', [step.file, step.hash])
    }
    await db.query('COMMIT')
    return { baseline, applied }
  } catch (error) {
    await db.query('ROLLBACK')
    throw error
  }
}

async function main() {
  const { default: pg } = await import('pg')
  const password = process.env.META_POSTGRES_PASSWORD || parseEnv(readFileSync(root + '.env', 'utf8')).META_POSTGRES_PASSWORD
  if (!password) throw Error('Задайте META_POSTGRES_PASSWORD в корневом .env')
  const statusOnly = process.argv.includes('--status')
  if (!statusOnly) execFileSync('docker', ['compose', 'up', '-d', '--wait', 'meta-db'], { cwd: root, stdio: 'inherit' })
  const db = new pg.Client({ host: '127.0.0.1', port: 5434, database: 'lastcase_meta',
    user: 'lastcase', password, connectionTimeoutMillis: 5000 })
  try {
    await db.connect()
  } catch (error) {
    if (statusOnly && error.code === 'ECONNREFUSED')
      throw Error('Нет подключения к lastcase_meta на 127.0.0.1:5434. Запустите pnpm db:up.')
    throw error
  }
  try {
    if (statusOnly) {
      const { inferred, applied, pending } = await migrationStatus(db)
      if (inferred) console.log('Журнала нет. Версия определена по столбцам public, без проверки истории изменений.')
      for (const file of applied) console.log(file.padEnd(40), inferred ? 'По структуре' : 'Применена')
      for (const file of pending) console.log(file.padEnd(40), 'Ожидает')
      console.log('Применено' + (inferred ? ' (по структуре)' : '') + ':', applied.length + '/' + (applied.length + pending.length))
      console.log('Ожидают применения:', pending.length)
      if (pending.length) console.log('Для обновления: pnpm db:migrate')
      return
    }
    const result = await migrate({ query: db.query.bind(db), exec: db.query.bind(db) }, { promote: process.argv.includes('--promote-players') })
    console.log('Уже применено:', result.baseline)
    console.log('Новые миграции:', result.applied.join(', ') || 'нет')
  } finally {
    await db.end()
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch(error => { console.error(error.message); process.exitCode = 1 })
}
