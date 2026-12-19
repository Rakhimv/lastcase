import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { migrate, migrationStatus, readMigrations } from './migrate.mjs'

const steps = readMigrations()
async function fresh(t, count) {
  const db = new PGlite()
  t.after(() => db.close())
  for (const step of steps.slice(0, count)) await db.exec(step.sql)
  return db
}

test('статус пустой базы, 009 с журналом и актуальной базы', async t => {
  const db = await fresh(t, 0)
  const names = steps.map(m => m.file)
  assert.deepEqual(await migrationStatus(db), { inferred: false, applied: [], pending: names })
  assert.equal((await db.query("SELECT to_regnamespace('lastcase_admin') AS n")).rows[0].n, null)
  await migrate(db, { migrations: steps.slice(0, 9) })
  assert.deepEqual(await migrationStatus(db), { inferred: false, applied: names.slice(0, 9), pending: names.slice(9) })
  await migrate(db)
  assert.deepEqual(await migrationStatus(db), { inferred: false, applied: names, pending: [] })
  await assert.rejects(migrationStatus(db, steps.slice(0, 10)), /011_admin/)
  await assert.rejects(migrationStatus(db, [{ ...steps[0], hash: 'changed' }]), /001_create_users/)
})

test('статус 009 без журнала не меняет схему и роли', async t => {
  const db = await fresh(t, 9)
  await db.exec("INSERT INTO users(email,password_hash) VALUES ('demo@example.org','test')")
  const status = await migrationStatus(db)
  assert.equal(status.inferred, true)
  assert.equal(status.applied.length, 9)
  assert.deepEqual(status.pending, steps.slice(9).map(m => m.file))
  const { rows } = await db.query(`SELECT role, to_regnamespace('lastcase_admin') AS journal,
    to_regclass('public.api_tokens') AS tokens FROM users`)
  assert.deepEqual(rows, [{ role: 'player', journal: null, tokens: null }])
  await db.exec('ALTER TABLE users ADD COLUMN unexpected int')
  await assert.rejects(migrationStatus(db), /public/)
})

test('распознаёт промежуточные версии 001–010 без журнала', async t => {
  const db = await fresh(t, 0)
  for (let n = 1; n <= 10; n++) {
    await db.exec(steps[n - 1].sql)
    const result = await migrate(db, { migrations: steps.slice(0, n) })
    assert.deepEqual(result, { baseline: n, applied: [] })
    await db.exec('DROP SCHEMA lastcase_admin CASCADE')
  }
})

test('чистая база, повторный запуск и изменение применённого файла', async t => {
  const db = await fresh(t, 0)
  assert.equal((await migrate(db)).applied.length, steps.length)
  assert.deepEqual((await migrate(db)).applied, [])
  await assert.rejects(migrate(db, { migrations: [{ ...steps[0], hash: 'changed' }] }), /001_create_users/)
})

test('009: отказ без согласия, затем 010 и 011 с сохранением пользователя', async t => {
  const db = await fresh(t, 9)
  await db.exec("INSERT INTO users(email,password_hash) VALUES ('demo@example.org','test')")
  await assert.rejects(migrate(db), /promote-players/)
  assert.equal((await db.query("SELECT to_regclass('public.api_tokens') AS t")).rows[0].t, null)
  const result = await migrate(db, { promote: true })
  assert.deepEqual(result.applied, steps.slice(9).map(m => m.file))
  assert.equal((await db.query('SELECT role FROM users')).rows[0].role, 'author')
  await db.exec("UPDATE users SET role='player'")
  await migrate(db)
  assert.equal((await db.query('SELECT role FROM users')).rows[0].role, 'player')
})

test('ручная установка до 011, отказ при частичной схеме и откат ошибки SQL', async t => {
  const db = await fresh(t, 11)
  await db.exec('ALTER TABLE cases ADD COLUMN unexpected int')
  await assert.rejects(migrate(db), /public/)
  await db.exec('ALTER TABLE cases DROP COLUMN unexpected')
  assert.equal((await migrate(db)).baseline, 11)
  const bad = { file: '999_error.sql', hash: 'test', sql: 'CREATE TABLE rollback_test(id int); SELECT 1/0;' }
  await assert.rejects(migrate(db, { migrations: [...steps, bad] }), /division by zero/)
  assert.equal((await db.query("SELECT to_regclass('public.rollback_test') AS t")).rows[0].t, null)
  assert.deepEqual((await migrate(db)).applied, [])
})
