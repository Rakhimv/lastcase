import pg from 'pg'

const MAX_ROWS = 500

export async function executeQuery(pool: pg.Pool, caseSlug: string, sql: string) {
    const client = await pool.connect()
    let discardConnection = false

    try {
        await client.query('BEGIN READ ONLY')

        const schema = `case_${caseSlug}`
        await client.query(`SET LOCAL search_path = ${pg.escapeIdentifier(schema)}`)

        const schemaResult = await client.query('SELECT current_schema() AS name')

        if (schemaResult.rows[0].name !== schema) {
            await client.query('ROLLBACK')
            return null
        }

        const cursorQuery = {
            text: `DECLARE player_result NO SCROLL CURSOR FOR ${sql}`,
            queryMode: 'extended' as const,
        }
        await client.query(cursorQuery)

        const result = await client.query({
            text: `FETCH FORWARD ${MAX_ROWS + 1} FROM player_result`,
            rowMode: 'array',
        })

        await client.query('COMMIT')

        const rows = result.rows.slice(0, MAX_ROWS)

        return {
            columns: result.fields.map(field => field.name),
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