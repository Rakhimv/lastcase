/**
 * Проверка кейсов на решаемость: эталонные запросы идут тем же путём, что и запросы игрока
 * (checkStatement + роль player), и обязаны вернуть ровно одну строку с верным ответом.
 * Ещё сверяем схему из case.json с настоящими таблицами.
 *
 *   pnpm --filter runner cases:validate [slug …]
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import { isCorrectAnswer, type CaseManifest } from '@lastcase/shared'
import { checkStatement } from '../src/checkStatement.js'
import { executeQuery } from '../src/executeQuery.js'

const CASES_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../cases')
const only = process.argv.slice(2)
const pool = new pg.Pool({ user: 'player', max: 1 })
const admin = new pg.Client({ connectionString: process.env.CASES_ADMIN_URL })
await admin.connect()

let failed = 0
const bad = (msg: string) => {
  failed++
  console.error(`  ✗ ${msg}`)
}

const slugs = readdirSync(CASES_DIR).filter(
  s => existsSync(path.join(CASES_DIR, s, 'case.json')) && (only.length === 0 || only.includes(s)),
)
if (slugs.length === 0) bad('не найдено ни одного кейса')

for (const slug of slugs) {
  console.log(slug)
  const c = JSON.parse(readFileSync(path.join(CASES_DIR, slug, 'case.json'), 'utf8')) as CaseManifest

  const { rows } = await admin.query<{ t: string; c: string }>(
    'SELECT table_name AS t, column_name AS c FROM information_schema.columns WHERE table_schema = $1',
    [`case_${slug}`],
  )
  const real = new Set(rows.map(r => `${r.t}.${r.c}`))
  const described = new Set(c.schema.flatMap(t => t.columns.map(col => `${t.name}.${col.name}`)))
  for (const x of real) if (!described.has(x)) bad(`${x} есть в базе, но не в case.json`)
  for (const x of described) if (!real.has(x)) bad(`${x} есть в case.json, но не в базе`)
  for (const t of c.schema)
    for (const col of t.columns)
      if (col.references && !real.has(col.references)) bad(`${t.name}.${col.name}: нет ${col.references}`)

  for (const s of c.stages) {
    const checked = await checkStatement(s.referenceSql, slug)
    if (!checked.ok) {
      bad(`этап ${s.id}: ${checked.error}`)
      continue
    }
    try {
      const r = await executeQuery(pool, slug, checked.sql)
      if (!r) bad(`этап ${s.id}: схема не загружена`)
      else if (r.rowCount !== 1) bad(`этап ${s.id}: эталон вернул строк: ${r.rowCount}, нужна одна`)
      else if (!isCorrectAnswer(s, String(r.rows[0][0]))) bad(`этап ${s.id}: эталон дал «${r.rows[0][0]}», ответ «${s.answer}»`)
      else console.log(`  ✓ этап ${s.id}: ${r.rows[0][0]}`)
    } catch (e) {
      bad(`этап ${s.id}: ${(e as Error).message}`)
    }
  }
}

await pool.end()
await admin.end()
if (failed) process.exitCode = 1
console.log(failed ? `\nОшибок: ${failed}` : '\nВсе кейсы решаемы')
