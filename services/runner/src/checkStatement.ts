import { parse } from 'libpg-query'

/**
 * Белый список функций, которые игрок может вызывать.
 * Всё остальное (pg_sleep, pg_read_file, set_config, dblink, lo_* …) запрещено.
 * Темы из ROADMAP: агрегаты, окна (LAG для таймлайнов), строки, даты, JSONB, полнотекст.
 */
const allowedFunctions = new Set([
    // агрегаты
    'count', 'sum', 'avg', 'min', 'max', 'string_agg', 'array_agg', 'bool_and', 'bool_or', 'every',
    // оконные
    'row_number', 'rank', 'dense_rank', 'percent_rank', 'cume_dist', 'ntile',
    'lag', 'lead', 'first_value', 'last_value', 'nth_value',
    // строки
    'lower', 'upper', 'length', 'char_length', 'trim', 'ltrim', 'rtrim', 'btrim',
    'substring', 'substr', 'position', 'strpos', 'replace', 'concat', 'concat_ws',
    'left', 'right', 'split_part', 'initcap', 'reverse', 'lpad', 'rpad', 'starts_with',
    'regexp_replace', 'regexp_match', 'regexp_like',
    // числа
    'round', 'abs', 'ceil', 'ceiling', 'floor', 'trunc', 'mod', 'power', 'sqrt', 'sign',
    // даты и время
    'now', 'date_trunc', 'date_part', 'extract', 'age', 'make_date', 'make_time', 'make_timestamp',
    'make_interval', 'to_char', 'to_date', 'to_timestamp', 'justify_interval', 'timezone',
    // JSONB
    'jsonb_array_elements', 'jsonb_array_elements_text', 'jsonb_array_length', 'jsonb_each',
    'jsonb_each_text', 'jsonb_object_keys', 'jsonb_extract_path_text', 'jsonb_typeof',
    // полнотекстовый поиск
    'to_tsvector', 'to_tsquery', 'plainto_tsquery', 'websearch_to_tsquery', 'ts_rank',
    // генераторы
    'generate_series', 'unnest',
])

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function funcName(call: Record<string, unknown>): string | null {
    if (!Array.isArray(call.funcname)) return null
    const parts = call.funcname.map(part =>
        isRecord(part) && isRecord(part.String) && typeof part.String.sval === 'string'
            ? part.String.sval
            : null,
    )
    if (parts.some(p => p === null)) return null
    // EXTRACT(...), SUBSTRING(... FROM ...), TRIM(...) парсер раскрывает в pg_catalog.<имя>
    if (parts.length === 2 && parts[0] === 'pg_catalog') return parts[1]
    if (parts.length === 1) return parts[0]
    return null
}

function checkNode(node: unknown, caseSchema: string): string | null {
    if (Array.isArray(node)) {
        for (const item of node) {
            const error = checkNode(item, caseSchema)
            if (error !== null) return error
        }
        return null
    }

    if (!isRecord(node)) return null

    if ('CommonTableExpr' in node) {
        const cte = node.CommonTableExpr

        if (!isRecord(cte) || !isRecord(cte.ctequery) || !('SelectStmt' in cte.ctequery)) {
            return 'Внутри WITH разрешены только запросы SELECT'
        }
    }

    if ('intoClause' in node) {
        return 'Создание таблиц через SELECT INTO недоступно'
    }

    if ('lockingClause' in node) {
        return 'Блокировка строк недоступна'
    }

    if ('RangeVar' in node) {
        const table = node.RangeVar

        if (!isRecord(table) || typeof table.relname !== 'string') {
            return 'Не удалось определить таблицу'
        }

        if (table.catalogname !== undefined) {
            return 'Укажите таблицу без имени базы данных'
        }

        if (table.schemaname !== undefined && table.schemaname !== caseSchema) {
            return 'Можно читать только таблицы текущего дела'
        }

        if (table.relname.startsWith('pg_')) {
            return 'Системные таблицы недоступны'
        }
    }

    if ('FuncCall' in node) {
        const call = node.FuncCall
        const name = isRecord(call) ? funcName(call) : null

        if (name === null || !allowedFunctions.has(name.toLowerCase())) {
            return 'Эта функция недоступна в запросах игрока'
        }
    }

    for (const child of Object.values(node)) {
        const error = checkNode(child, caseSchema)
        if (error !== null) return error
    }

    return null
}

export type CheckResult = { ok: true; sql: string } | { ok: false; error: string }

/**
 * Проверяет запрос игрока и возвращает ровно текст одного SELECT —
 * без завершающей «;» и хвостовых комментариев (иначе DECLARE CURSOR … FOR ломается).
 */
export async function checkStatement(sql: string, caseSlug: string | null): Promise<CheckResult> {
    let tree: Awaited<ReturnType<typeof parse>>
    try {
        tree = await parse(sql)
    } catch {
        return { ok: false, error: 'Не удалось разобрать SQL. Проверьте синтаксис запроса' }
    }

    if (tree.stmts.length !== 1) {
        return { ok: false, error: 'Введите ровно одну SQL-команду' }
    }

    const { stmt: statement, stmt_location: location = 0, stmt_len: len } = tree.stmts[0]

    if (!statement || !('SelectStmt' in statement)) {
        return { ok: false, error: 'Разрешены только запросы SELECT' }
    }

    const error = checkNode(statement, caseSlug === null ? '' : `case_${caseSlug}`)
    if (error !== null) return { ok: false, error }

    // stmt_location/stmt_len — в байтах UTF-8, а не в символах JS
    const bytes = Buffer.from(sql, 'utf8')
    const end = len === undefined || len === 0 ? bytes.length : location + len
    return { ok: true, sql: bytes.subarray(location, end).toString('utf8').trim() }
}
