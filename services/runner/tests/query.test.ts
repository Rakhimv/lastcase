import { setTimeout as delay } from 'node:timers/promises'
import { beforeEach, describe, expect, it } from 'vitest'

const url = `http://127.0.0.1:${process.env.RUNNER_PORT ?? 4001}/query`

async function postQuery(sql: string) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ caseSlug: 'test', sql }),
  })

  return {
    status: response.status,
    body: await response.json(),
  }
}

describe('POST /query', () => {
  beforeEach(async () => {
    await delay(1100)
  })

  it('возвращает улику и имя человека из case_test', async () => {
    const result = await postQuery(`
      SELECT c.description, p.name
      FROM clues AS c
      JOIN people AS p ON p.id = c.found_by
      WHERE c.description = 'Brass key'
    `)

    expect(result.status).toBe(200)
    expect(result.body).toMatchObject({
      columns: [
        { name: 'description', type: 'text' },
        { name: 'name', type: 'text' },
      ],
      rows: [['Brass key', 'Konstantin']],
      rowCount: 1,
      truncated: false,
      durationMs: expect.any(Number),
      error: null,
    })
  })

  it.each([
    'DROP TABLE clues',
    'SELECT pg_sleep(10)',
    'SELECT 1; SELECT 2;',
    'SELECT * FROM pg_catalog.pg_class',
  ])('возвращает 400 для запрещённого SQL: %s', async (sql) => {
    const result = await postQuery(sql)

    expect(result.status).toBe(400)
    expect(result.body).toMatchObject({
      rows: [],
      rowCount: 0,
      error: { code: expect.any(String), message: expect.any(String) },
    })
  })

  it.each([
    { requested: 500, truncated: false },
    { requested: 501, truncated: true },
    { requested: 1_000_000, truncated: true },
  ])('ограничивает выборку из $requested строк', async ({ requested, truncated }) => {
    const result = await postQuery(`SELECT generate_series(1, ${requested}) AS n`)

    expect(result.status).toBe(200)
    expect(result.body).toMatchObject({
      columns: [{ name: 'n', type: 'int4' }],
      rowCount: 500,
      truncated,
      error: null,
    })
    expect(result.body).toHaveProperty('rows.length', 500)
  })

  it('возвращает читаемую ошибку PostgreSQL для неизвестного столбца', async () => {
    const result = await postQuery('SELECT missing_column FROM clues')

    expect(result.status).toBe(400)
    expect(result.body).toMatchObject({
      rows: [],
      rowCount: 0,
      error: { code: '42703', message: expect.stringContaining('missing_column') },
    })
    expect(result.body).not.toHaveProperty('stack')
  })

  it('ограничивает запросы с одного IP и снова разрешает их через секунду', async () => {
    const first = await postQuery('SELECT 1')
    const second = await postQuery('SELECT 1')

    expect(first.status).toBe(200)
    expect(second.status).toBe(429)
    expect(second.body).toMatchObject({
      rows: [],
      error: { code: 'RATE_LIMIT', message: expect.any(String) },
    })

    await delay(1100)

    const third = await postQuery('SELECT 1')
    expect(third.status).toBe(200)
  })
})