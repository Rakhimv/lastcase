/**
 * Загрузка кейсов из cases/<slug>/ в БД кейсов: каждая история — схема case_<slug>.
 * Форматы папки кейса:
 *   seed.sql             — схема + данные, без префикса схемы (выполняется с search_path = case_<slug>)
 *   schema.sql, story.sql — сами создают case_<slug> с явным префиксом
 * После загрузки игроку (player) выдаётся только USAGE + SELECT на эту схему.
 *
 *   pnpm --filter runner cases:load            — все кейсы
 *   pnpm --filter runner cases:load last-commit — один
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const CASES_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../cases')
const adminUrl = process.env.CASES_ADMIN_URL
if (!adminUrl) {
  console.error('Задайте CASES_ADMIN_URL в services/runner/.env (см. .env.example)')
  process.exit(1)
}

const only = process.argv.slice(2)
const slugs = readdirSync(CASES_DIR, { withFileTypes: true })
  .filter(d => d.isDirectory() && /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/.test(d.name))
  .map(d => d.name)
  .filter(s => only.length === 0 || only.includes(s))

const client = new pg.Client({ connectionString: adminUrl })
await client.connect()

for (const slug of slugs) {
  const dir = path.join(CASES_DIR, slug)
  const schema = pg.escapeIdentifier(`case_${slug}`)
  const read = (f: string) => readFileSync(path.join(dir, f), 'utf8')
  const started = Date.now()

  try {
    await client.query('BEGIN')
    await client.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`)

    if (existsSync(path.join(dir, 'seed.sql'))) {
      await client.query(`CREATE SCHEMA ${schema}`)
      await client.query(`SET LOCAL search_path = ${schema}`)
      await client.query(read('seed.sql'))
    } else if (existsSync(path.join(dir, 'schema.sql'))) {
      await client.query(read('schema.sql'))
      if (existsSync(path.join(dir, 'story.sql'))) await client.query(read('story.sql'))
    } else {
      console.warn(`- ${slug}: нет seed.sql или schema.sql — пропускаю`)
      await client.query('ROLLBACK')
      continue
    }

    await client.query(`REVOKE ALL ON SCHEMA ${schema} FROM PUBLIC`)
    await client.query(`GRANT USAGE ON SCHEMA ${schema} TO player`)
    await client.query(`GRANT SELECT ON ALL TABLES IN SCHEMA ${schema} TO player`)
    await client.query('COMMIT')
    console.log(`✓ ${slug} → case_${slug} (${Date.now() - started} мс)`)
  } catch (error) {
    await client.query('ROLLBACK')
    console.error(`✗ ${slug}: ${(error as Error).message}`)
    process.exitCode = 1
  }
}

await client.end()
