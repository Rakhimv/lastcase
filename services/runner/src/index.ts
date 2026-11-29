import Fastify from 'fastify'
import pg from 'pg'
import { checkStatement } from './checkStatement.js'
import { executeQuery } from './executeQuery.js'
import rateLimit from '@fastify/rate-limit'

const app = Fastify({ logger: true })

await app.register(rateLimit, {
  global: false,
  max: 1,
  timeWindow: 1000,
  keyGenerator: (request) => request.ip,
})

const checkQueryRate = app.createRateLimit()

const pool = new pg.Pool({
  user: 'player',
  connectionTimeoutMillis: 3000,
})

app.addHook('onClose', async () => {
  await pool.end()
})

app.get('/health', async () => {
  return { status: 'ok' }
})

type QueryBody = {
  caseSlug: string
  sql: string
}

app.post<{ Body: QueryBody }>('/query', {
  onRequest: async (request, reply) => {
    const limit = await checkQueryRate(request)

    if (!limit.isAllowed && limit.isExceeded) {
      return reply
        .code(429)
        .header('Retry-After', '1')
        .send({
          columns: [],
          rows: [],
          rowCount: 0,
          truncated: false,
          durationMs: 0,
          error: 'Слишком частые запросы. Повторите через секунду.',
        })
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
        sql: { type: 'string', minLength: 1 },
      },
    },
  },
}, async (request, reply) => {
  const { caseSlug, sql } = request.body
  const started = performance.now()

  request.log.info({ caseSlug, sqlLength: sql.length }, 'Query received')

  function durationMs() {
    return Math.round(performance.now() - started)
  }

  function errorResult(message: string) {
    return {
      columns: [],
      rows: [],
      rowCount: 0,
      truncated: false,
      durationMs: durationMs(),
      error: message,
    }
  }

  const validationError = await checkStatement(sql, caseSlug)

  if (validationError) {
    return reply.code(400).send(errorResult(validationError))
  }

  try {
    const result = await executeQuery(pool, caseSlug, sql)

    if (result === null) {
      return reply.code(404).send(errorResult('Дело не найдено'))
    }

    return reply.send({
      ...result,
      durationMs: durationMs(),
      error: null,
    })
  } catch (error) {
    if (error instanceof pg.DatabaseError) {
      if (error.code === '57014') {
        return reply.code(408).send(errorResult('Запрос превысил лимит времени'))
      }

      if (error.code?.startsWith('22') || error.code?.startsWith('42')) {
        return reply.code(400).send(errorResult(error.message))
      }
    }

    request.log.error({ err: error }, 'Database query failed')
    return reply.code(503).send(errorResult('Не удалось выполнить запрос к базе'))
  }
})

const result = await pool.query(
  'SELECT current_database() AS database, current_user AS username'
)

app.log.info(result.rows[0], 'Connected to PostgreSQL')

await app.listen({ host: '127.0.0.1', port: 3001 })