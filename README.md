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

## База данных

Две базы PostgreSQL 16:

- **lastcase_meta** (:5434) — платформа: пользователи, сессии, дела авторов, этапы, подсказки, MCP-токены. Схема — миграции в `db/meta/migrations/`.
- **cases** (:5433) — готовые дела, по схеме `case_<slug>` на каждое. Игрок читает их под ролью `player` (только `SELECT`).

```mermaid
erDiagram
  users ||--o{ auth_sessions : "user_id, CASCADE"
  users ||--o{ api_tokens : "user_id, CASCADE"
  users ||--o{ cases : "author_id, без CASCADE"
  cases ||--o{ stages : "case_id, CASCADE"
  stages ||--o{ hints : "stage_id, CASCADE"

  users {
    uuid id PK
    text email UK "UNIQUE lower(email)"
    text password_hash "scrypt"
    text role "player | author | admin"
    timestamptz blocked_at
    timestamptz created_at
  }
  auth_sessions {
    text token_hash PK "SHA-256 токена из cookie"
    uuid user_id FK
    timestamptz created_at
    timestamptz expires_at
  }
  api_tokens {
    uuid id PK
    uuid user_id FK
    text name
    text token_hash UK "SHA-256"
    timestamptz created_at
    timestamptz last_used_at
  }
  cases {
    uuid id PK
    uuid author_id FK
    text title
    text brief
    text status "draft | review | published"
    text dataset_slug "готовый набор или custom"
    jsonb custom_tables "таблицы автора"
    jsonb published_stages "снимок этапов для игроков"
    bytea cover_webp
    text review_note
    timestamptz created_at
    timestamptz updated_at "версия для оптимистичной блокировки"
  }
  stages {
    uuid id PK
    uuid case_id FK
    int position "UNIQUE (case_id, position)"
    text title
    text question
    text answer
    text reference_sql
    text evidence_title
    text evidence_description
    text evidence_icon
    text evidence_image
  }
  hints {
    uuid id PK
    uuid stage_id FK
    int position "UNIQUE (stage_id, position)"
    text body
  }
```

Все связи «один ко многим». Удаление дела каскадом удаляет этапы и подсказки; пользователя с делами удалить нельзя.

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
