# LastCase — SQL detective game

Раскрывай дела запросами к Postgres. План работ — в [ROADMAP.md](ROADMAP.md).

## Структура

```
apps/web/          Next.js 16 (App Router) — сайт и мета-API
services/runner/   исполнитель SQL игрока (Fastify + libpg-query + pg)
packages/shared/   общие типы и контракт API (@lastcase/shared)
db/cases/init/     init-скрипт БД кейсов (роль player)
cases/<slug>/      кейсы: case.json (сюжет, этапы, ответы) + seed.sql (данные)
docs/design/       макеты и исходники логотипа
```

## Быстрый старт (только фронт, без Docker)

```bash
pnpm install
pnpm dev          # http://localhost:3000/case/last-commit
```

Без `RUNNER_URL` запросы игрока выполняются в dev-песочнице на PGlite (Postgres в WASM).

## Полный стек (фронт + runner + Postgres)

Нужны Node 22+, pnpm 10+, Docker.

```bash
pnpm install
cp .env.example .env                                  # пароли БД
cp services/runner/.env.example services/runner/.env  # PGPASSWORD = CASES_PLAYER_PASSWORD
echo RUNNER_URL=http://127.0.0.1:4001 > apps/web/.env.local

pnpm db:up                           # cases на :5433, meta на :5434
pnpm --filter runner cases:load      # cases/* → схемы case_<slug> + права player
pnpm --filter runner dev             # runner на :4001
pnpm dev                             # сайт на :3000
```

### Runner: что разрешено игроку

- ровно один `SELECT` / `WITH … SELECT` (проверка AST через libpg-query);
- только таблицы своего кейса; `pg_*`, `information_schema`, чужие схемы запрещены;
- функции — по белому списку (`services/runner/src/checkStatement.ts`): агрегаты, окна, строки, даты, JSONB, полнотекст;
- read-only транзакция, `statement_timeout 3s`, максимум 500 строк (курсор), 1 запрос/с на игрока (`x-player-id`).

Ответ — `QueryResponse` из `@lastcase/shared`; ошибки — `{ code, message }`.

## Проверки перед PR

```bash
pnpm typecheck && pnpm lint
pnpm --filter runner test          # юнит-тесты проверки SQL
pnpm --filter runner test:api      # API-тесты (нужен запущенный runner + БД)
pnpm --filter runner cases:validate  # эталонные запросы всех кейсов дают верный ответ
```

## Правила

- В `main` напрямую не пушим, только PR + ревью второго
- Коммиты: `feat: …`, `fix: …`, `chore: …`
- `packages/shared` меняем только через PR, который видели оба
