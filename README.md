# LastCase — SQL detective game

Раскрывай дела запросами к Postgres. План работ — в [ROADMAP.md](ROADMAP.md).

## Структура

```
apps/web/          Next.js 16 (App Router) — сайт и мета-API
services/runner/   исполнитель SQL игрока (песочница)
packages/shared/   общие типы и контракт API (@lastcase/shared)
db/cases/init/     init-скрипты БД кейсов (роль player)
db/meta/           миграции мета-БД
cases/<slug>/      кейсы
```

## Запуск локально

Нужны Node 22+, pnpm 10+, Docker.

```bash
pnpm install
cp .env.example .env
pnpm db:up        # Postgres: meta на :5432, cases на :5433
pnpm dev          # http://localhost:3000
```

Проверки перед PR:

```bash
pnpm typecheck && pnpm lint
```

## Правила

- В `main` напрямую не пушим, только PR + ревью второго
- Коммиты: `feat: …`, `fix: …`, `chore: …`
- `packages/shared` меняем только через PR, который видели оба

## Стиль

Бумага, чернила и один красный акцент. Тёмная тема — «ночной офис» (по `prefers-color-scheme`).
Шрифты: Oswald (заголовки) + IBM Plex Mono (текст и SQL), оба с кириллицей.
Цвета — CSS-переменные в `apps/web/src/app/globals.css` (`bg-paper`, `text-ink`, `text-red`…).
