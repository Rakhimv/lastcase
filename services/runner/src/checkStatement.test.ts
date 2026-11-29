import { describe, expect, it } from 'vitest'
import { checkStatement } from './checkStatement.js'

describe('checkStatement', () => {
    it('пропускает один SELECT', async () => {
        const error = await checkStatement('SELECT * FROM clues', 'test')
        expect(error).toBeNull()
    })

    it('пропускает WITH, который заканчивается SELECT', async () => {
        const error = await checkStatement(
            'WITH numbers AS (SELECT 1 AS n) SELECT n FROM numbers',
            'test',
        )
        expect(error).toBeNull()
    })

    it('отклоняет две команды в одном запросе', async () => {
        const error = await checkStatement('SELECT 1; SELECT 2;', 'test')
        expect(error).toBe('Введите ровно одну SQL-команду')
    })

    it('разрешает точку с запятой внутри строки', async () => {
        const error = await checkStatement("SELECT 'ключ; улика'", 'test')
        expect(error).toBeNull()
    })

    it('отклоняет DROP TABLE', async () => {
        const error = await checkStatement('DROP TABLE clues', 'test')
        expect(error).toBe('Разрешены только запросы SELECT')
    })

    it('разрешает COUNT при подсчёте улик', async () => {
        const error = await checkStatement('SELECT count(*) FROM clues', 'test')
        expect(error).toBeNull()
    })

    it('разрешает слово pg_sleep внутри строки', async () => {
        const error = await checkStatement("SELECT 'pg_sleep'", 'test')
        expect(error).toBeNull()
    })

    it('отклоняет вызов pg_sleep', async () => {
        const error = await checkStatement('SELECT pg_sleep(10)', 'test')
        expect(error).toBe('Эта функция недоступна в запросах игрока')
    })

    it('проверяет функции и во вложенном SELECT', async () => {
        const error = await checkStatement('SELECT (SELECT pg_sleep(10))', 'test')
        expect(error).toBe('Эта функция недоступна в запросах игрока')
    })

    it('разрешает явное имя схемы только для выбранного дела', async () => {
        const sql = 'SELECT * FROM case_test.clues'

        expect(await checkStatement(sql, 'test')).toBeNull()
        expect(await checkStatement(sql, 'other'))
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
        expect(await checkStatement(sql, 'test')).toBe(expectedError)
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
        expect(await checkStatement(sql, 'test')).toBe(message)
    })
})
