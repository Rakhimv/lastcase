import { describe, expect, it } from 'vitest'
import { checkStatement } from './checkStatement.js'

/** текст ошибки или null, если запрос пропущен */
async function errorOf(sql: string, slug = 'test') {
    const r = await checkStatement(sql, slug)
    return r.ok ? null : r.error
}

describe('checkStatement', () => {
    it('пропускает один SELECT', async () => {
        const error = await errorOf('SELECT * FROM clues', 'test')
        expect(error).toBeNull()
    })

    it('пропускает WITH, который заканчивается SELECT', async () => {
        const error = await errorOf(
            'WITH numbers AS (SELECT 1 AS n) SELECT n FROM numbers',
            'test',
        )
        expect(error).toBeNull()
    })

    it('отклоняет две команды в одном запросе', async () => {
        const error = await errorOf('SELECT 1; SELECT 2;', 'test')
        expect(error).toBe('Введите ровно одну SQL-команду')
    })

    it('разрешает точку с запятой внутри строки', async () => {
        const error = await errorOf("SELECT 'ключ; улика'", 'test')
        expect(error).toBeNull()
    })

    it('отклоняет DROP TABLE', async () => {
        const error = await errorOf('DROP TABLE clues', 'test')
        expect(error).toBe('Разрешены только запросы SELECT')
    })

    it('разрешает COUNT при подсчёте улик', async () => {
        const error = await errorOf('SELECT count(*) FROM clues', 'test')
        expect(error).toBeNull()
    })

    it('разрешает слово pg_sleep внутри строки', async () => {
        const error = await errorOf("SELECT 'pg_sleep'", 'test')
        expect(error).toBeNull()
    })

    it('отклоняет вызов pg_sleep', async () => {
        const error = await errorOf('SELECT pg_sleep(10)', 'test')
        expect(error).toBe('Эта функция недоступна в запросах игрока')
    })

    it('проверяет функции и во вложенном SELECT', async () => {
        const error = await errorOf('SELECT (SELECT pg_sleep(10))', 'test')
        expect(error).toBe('Эта функция недоступна в запросах игрока')
    })

    it('разрешает явное имя схемы только для выбранного дела', async () => {
        const sql = 'SELECT * FROM case_test.clues'

        expect(await errorOf(sql, 'test')).toBeNull()
        expect(await errorOf(sql, 'other'))
            .toBe('Можно читать только таблицы текущего дела')
    })

    it.each([
        ['SELECT * FROM pg_catalog.pg_class', 'Можно читать только таблицы текущего дела'],
        ['SELECT * FROM information_schema.tables', 'Можно читать только таблицы текущего дела'],
        ['SELECT * FROM pg_class', 'Системные таблицы недоступны'],
        [
            'SELECT * FROM (SELECT * FROM case_other.clues) AS evidence',
            'Можно читать только таблицы текущего дела',
        ],
    ])('проверяет источник данных: %s', async (sql, expectedError) => {
        expect(await errorOf(sql)).toBe(expectedError)
    })

    it.each([
        [
            'WITH changed AS (DELETE FROM clues WHERE false RETURNING id) SELECT id FROM changed',
            'Внутри WITH разрешены только запросы SELECT',
        ],
        [
            'SELECT 1 AS n INTO scratch_result',
            'Создание таблиц через SELECT INTO недоступно',
        ],
        [
            'SELECT id FROM clues FOR UPDATE',
            'Блокировка строк недоступна',
        ],
    ])('отклоняет операцию, выходящую за пределы чтения: %s', async (sql, message) => {
        expect(await errorOf(sql)).toBe(message)
    })

    it.each([
        "SELECT extract(hour FROM logged_at) FROM access_logs",
        "SELECT substring(body FROM 1 FOR 10), trim(both ' ' FROM body) FROM messages",
        "SELECT full_name, lag(logged_at) OVER (ORDER BY logged_at) FROM access_logs",
        "SELECT date_trunc('day', logged_at)::date, coalesce(room, '-') FROM access_logs",
        "SELECT * FROM messages WHERE body ILIKE '%слива%'",
    ])('пропускает частые функции детектива: %s', async (sql) => {
        expect(await errorOf(sql)).toBeNull()
    })

    it.each([
        ['SELECT 1;', 'SELECT 1'],
        ['SELECT 1;  -- комментарий', 'SELECT 1'],
        ["  SELECT 'улика' AS u ;\n", "SELECT 'улика' AS u"],
    ])('возвращает чистый текст одного SELECT: %j', async (sql, expected) => {
        const r = await checkStatement(sql, 'test')
        expect(r).toEqual({ ok: true, sql: expected })
    })

    it('отклоняет pg_catalog-функции вне белого списка', async () => {
        expect(await errorOf('SELECT pg_catalog.pg_sleep(1)')).toBe('Эта функция недоступна в запросах игрока')
    })
})
