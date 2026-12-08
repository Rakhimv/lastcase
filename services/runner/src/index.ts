import Fastify from 'fastify'
import pg from 'pg'
import rateLimit from '@fastify/rate-limit'
import type { QueryError, QueryRequest, QueryResponse } from '@lastcase/shared'
import { checkStatement } from './checkStatement.js'
import { executeQuery } from './executeQuery.js'

const PORT = Number(process.env.RUNNER_PORT ?? 4001)
const HOST = process.env.RUNNER_HOST ?? '127.0.0.1'

const app = Fastify({ logger: true })

await app.register(rateLimit, {
  global: false,
  max: 1,
  timeWindow: 1000,
  // запросы идут через сервер Next — у всех игроков один IP, поэтому ключ — id игрока
  keyGenerator: (request) => String(request.headers['x-player-id'] ?? request.ip),
})

const checkQueryRate = app.createRateLimit()

// подключение — из PGHOST/PGPORT/PGDATABASE/PGPASSWORD, пользователь всегда player
const pool = new pg.Pool({
  user: 'player',
  connectionTimeoutMillis: 3000,
  max: Number(process.env.RUNNER_POOL_SIZE ?? 10),
})

app.addHook('onClose', async () => {
  await pool.end()
})

app.get('/health', async () => {
  return { status: 'ok' }
})

function result(started: number, error: QueryError | null, data?: Omit<QueryResponse, 'durationMs' | 'error'>): QueryResponse {
  return {
    columns: [],
    rows: [],
    rowCount: 0,
    truncated: false,
    ...data,
    durationMs: Math.round(performance.now() - started),
    error,
  }
}

app.post<{ Body: QueryRequest; Reply: QueryResponse }>('/query', {
  onRequest: async (request, reply) => {
    const limit = await checkQueryRate(request)

    if (!limit.isAllowed && limit.isExceeded) {
      return reply
        .code(429)
        .header('Retry-After', '1')
        .send(result(performance.now(), { code: 'RATE_LIMIT', message: 'Слишком частые запросы. Повторите через секунду.' }))
    }
  },

  schema: {
    body: {
      type: 'object',
      required: ['caseSlug', 'sql'],
      properties: {
        caseSlug: {
          type: 'string',
          minLength: 1,
          maxLength: 58,
          pattern: '^[a-z0-9]+(?:[-_][a-z0-9]+)*$',
        },
        sql: { type: 'string', minLength: 1, maxLength: 10_000 },
        tables: {
          type: 'array', minItems: 1, maxItems: 12, items: {
            type: 'object', required: ['name', 'columns', 'rows'], properties: {
              name: { type: 'string', pattern: '^(?!pg_)[a-z][a-z0-9_]{0,62}$' },
              columns: { type: 'array', minItems: 1, maxItems: 32, items: {
                type: 'object', required: ['name', 'type'], properties: {
                  name: { type: 'string', pattern: '^[a-z][a-z0-9_]{0,62}$' },
                  type: { enum: ['text', 'numeric'] },
                },
              } },
              rows: { type: 'array', maxItems: 10000, items: {
                type: 'array', maxItems: 32, items: { type: ['string', 'null'] },
              } },
            },
          },
        },
      },
    },
  },
}, async (request, reply) => {
  const { caseSlug, sql, tables } = request.body
  const started = performance.now()

  request.log.info({ caseSlug, sqlLength: sql.length }, 'Query received')

  const checked = await checkStatement(sql, tables ? null : caseSlug)

  if (!checked.ok) {
    return reply.code(400).send(result(started, { code: 'FORBIDDEN', message: checked.error }))
  }

  try {
    const data = await executeQuery(pool, caseSlug, checked.sql, tables)

    if (data === null) {
      return reply.code(404).send(result(started, { code: 'NOT_FOUND', message: 'Дело не найдено' }))
    }

    return reply.send(result(started, null, data))
  } catch (error) {
    if (error instanceof pg.DatabaseError) {
      const position = error.position ? Number(error.position) : undefined

      if (error.code === '57014') {
        return reply.code(408).send(result(started, { code: 'TIMEOUT', message: 'Запрос превысил лимит времени (3 с)' }))
      }

      // 22 — ошибки данных, 42 — синтаксис/имена, 0A — не поддерживается, 25 — запись в read-only
      if (/^(22|42|0A|25)/.test(error.code ?? '')) {
        return reply.code(400).send(result(started, { code: error.code!, message: error.message, position }))
      }
    }

    request.log.error({ err: error }, 'Database query failed')
    return reply.code(503).send(result(started, { code: 'UNAVAILABLE', message: 'Не удалось выполнить запрос к базе' }))
  }
})

const who = await pool.query('SELECT current_database() AS database, current_user AS username')
app.log.info(who.rows[0], 'Connected to PostgreSQL')

await app.listen({ host: HOST, port: PORT })
