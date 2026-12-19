# LastCase — SQL detective game

Раскрывай дела запросами к Postgres. План работ — в [ROADMAP.md](ROADMAP.md).

[Руководство пользователя](docs/user-guide.md) · [Развёртывание в Windows](docs/deployment.md) · [ER-диаграммы](docs/analytics/er-diagram.md) · [Тестирование](docs/testing.md) · [API](docs/api.md) · [Транзакции](docs/transactions.md)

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
```

В `apps/web/.env.local` укажите параметры подключения. Сохраните остальные настройки, если файл уже существует.

```dotenv
RUNNER_URL=http://127.0.0.1:4001
META_DB_HOST=127.0.0.1
META_DB_PORT=5434
META_DB_NAME=lastcase_meta
META_DB_USER=lastcase
META_POSTGRES_PASSWORD=тот_же_пароль_что_в_корневом_env
```

```bash
pnpm db:up                           # cases на :5433, meta на :5434
pnpm db:migrate                      # обновить структуру lastcase_meta
pnpm --filter runner cases:load      # cases/* → схемы case_<slug> + права player
pnpm --filter runner dev             # runner на :4001
pnpm dev                             # в другом терминале, сайт на :3000
```

### Миграции мета-базы

Команда `pnpm db:status` показывает применённые и ожидающие миграции в работающей `lastcase_meta`. Она не запускает Docker и не меняет базу. Если контейнеры остановлены, сначала выполните `pnpm db:up`.

При наличии записей команда сверяет имена и контрольные суммы SQL-файлов с журналом. Расхождение приводит к ошибке. Без записей версия оценивается по столбцам `public` с помощью временной PGlite в памяти. Статус не проверяет содержимое пользовательских данных.

После установки зависимостей и настройки корневого `.env` достаточно выполнить `pnpm db:migrate`. Docker Desktop должен работать. Команда сама запускает контейнер `meta-db` и ждёт готовности PostgreSQL. Игровая база не изменяется.

При первом запуске без журнала скрипт сравнивает столбцы схемы `public` с версиями 001–011 в отдельной пробной схеме. Сравниваются имена, типы, обязательность и значения по умолчанию. Индексы, ограничения и изменения данных при таком распознавании не проверяются. Неизвестная структура прерывает обновление.

Миграция 011 меняет роль всех существующих игроков с `player` на `author`. Если такие записи есть, скрипт откатывает изменения и сообщает их число. Только если вы хотите дать им права автора, выполните `pnpm db:migrate --promote-players`.

Новые SQL-файлы добавляйте в `db/meta/migrations/` по порядку, например `012_example.sql`. Не меняйте применённые файлы. Журнал `lastcase_admin.migrations` хранит имена и контрольные суммы. Все новые шаги одного запуска выполняются в общей транзакции. При ошибке весь запуск откатывается. Перед обновлением ценной базы сделайте резервную копию.

Команда `pnpm db:test` проверяет миграции на временной PGlite без Docker.

### Runner: что разрешено игроку

- ровно один `SELECT` / `WITH … SELECT` (проверка AST через libpg-query);
- только таблицы своего кейса; `pg_*`, `information_schema`, чужие схемы запрещены;
- функции — по белому списку (`services/runner/src/checkStatement.ts`): агрегаты, окна, строки, даты, JSONB, полнотекст;
- read-only транзакция, `statement_timeout 3s`, максимум 500 строк (курсор), 1 запрос/с на игрока (`x-player-id`).

Ответ — `QueryResponse` из `@lastcase/shared`; ошибки — `{ code, message }`.

## Проверки перед PR

```bash
pnpm typecheck && pnpm lint
pnpm db:test                         # тесты миграций
pnpm --filter web test               # авторизация и управление пользователями
pnpm --filter runner test            # проверка SQL-запросов
pnpm --filter runner test:api        # API-тесты (нужен запущенный Runner и БД)
pnpm --filter runner cases:validate  # проверка решаемости дел
```

Описание тестов, тестовых данных и сценариев ручной проверки
приведено в [документации по тестированию](docs/testing.md).