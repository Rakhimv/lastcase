import { parse } from 'libpg-query'

const allowedFunctions = new Set([
    'count', 'sum', 'avg', 'min', 'max',
    'lower', 'upper', 'length', 'round', 'abs',
    'generate_series',
])

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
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
        const message = 'Эта функция недоступна в запросах игрока'

        if (!isRecord(call) || !Array.isArray(call.funcname)) return message
        if (call.funcname.length !== 1) return message

        const part = call.funcname[0]
        if (!isRecord(part) || !isRecord(part.String)) return message

        const name = part.String.sval
        if (typeof name !== 'string' || !allowedFunctions.has(name)) return message
    }

    for (const child of Object.values(node)) {
        const error = checkNode(child, caseSchema)
        if (error !== null) return error
    }

    return null
}

export async function checkStatement(sql: string, caseSlug: string): Promise<string | null> {
    try {
        const tree = await parse(sql)

        if (tree.stmts.length !== 1) {
            return 'Введите ровно одну SQL-команду'
        }

        const statement = tree.stmts[0].stmt

        if (!statement || !('SelectStmt' in statement)) {
            return 'Разрешены только запросы SELECT'
        }

        return checkNode(statement, `case_${caseSlug}`)
    } catch {
        return 'Не удалось разобрать SQL. Проверьте синтаксис запроса'
    }
}