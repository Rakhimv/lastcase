import pg from 'pg'
import { withImportedTables, type ImportedTable, type CellValue, type QueryColumn } from '@lastcase/shared'

export const MAX_ROWS = 500

// OID -> имя типа Postgres для подсказок в UI
const TYPE_NAMES: Record<number, string> = {
    16: 'bool', 20: 'int8', 21: 'int2', 23: 'int4', 25: 'text', 700: 'float4', 701: 'float8',
    1043: 'varchar', 1082: 'date', 1083: 'time', 1114: 'timestamp', 1184: 'timestamptz',
    1186: 'interval', 1700: 'numeric', 3802: 'jsonb', 114: 'json', 2950: 'uuid',
}

// Даты, время и большие числа отдаём строкой как есть: без сдвига часовых поясов и потери точности
const RAW_TEXT = new Set([20, 1082, 1083, 1114, 1184, 1186, 1700])
const types = {
    getTypeParser(oid: number, format?: 'text' | 'binary') {
        if (RAW_TEXT.has(oid)) return (value: string) => value
        return pg.types.getTypeParser(oid, format)
    },
}

function toCell(value: unknown): CellValue {
    if (value === null || value === undefined) return null
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value
    return JSON.stringify(value)
}

export type ExecuteResult = {
    columns: QueryColumn[]
    rows: CellValue[][]
    rowCount: number
    truncated: boolean
}

/** null — схемы кейса нет (или у игрока нет к ней доступа) */
export async function executeQuery(pool: pg.Pool, caseSlug: string, sql: string, tables?: ImportedTable[]): Promise<ExecuteResult | null> {
    const client = await pool.connect()
    let discardConnection = false

    try {
        await client.query('BEGIN READ ONLY')

        const schema = tables ? 'pg_catalog' : `case_${caseSlug}`
        await client.query(`SET LOCAL search_path = ${pg.escapeIdentifier(schema)}`)

        const schemaResult = await client.query('SELECT current_schema() AS name')

        if (schemaResult.rows[0].name !== schema) {
            await client.query('ROLLBACK')
            return null
        }

        // курсор + FETCH MAX_ROWS+1: огромная выборка не выгружается целиком
        // extended-протокол: Postgres сам отклонит несколько команд в одной строке
        // (queryMode есть в pg, но пока нет в @types/pg)
        const query = tables ? withImportedTables(sql, tables) : { text: sql, values: [] }
        await client.query({
            text: `DECLARE player_result NO SCROLL CURSOR FOR ${query.text}`,
            values: query.values,
            queryMode: 'extended',
        } as pg.QueryConfig)

        const result = await client.query({
            text: `FETCH FORWARD ${MAX_ROWS + 1} FROM player_result`,
            rowMode: 'array',
            types,
        })

        await client.query('COMMIT')

        const rows = (result.rows as unknown[][]).slice(0, MAX_ROWS).map(row => row.map(toCell))

        return {
            columns: result.fields.map(field => ({
                name: field.name,
                type: TYPE_NAMES[field.dataTypeID] ?? String(field.dataTypeID),
            })),
            rows,
            rowCount: rows.length,
            truncated: result.rows.length > MAX_ROWS,
        }
    } catch (error) {
        try {
            await client.query('ROLLBACK')
        } catch {
            discardConnection = true
        }

        throw error
    } finally {
        client.release(discardConnection)
    }
}
