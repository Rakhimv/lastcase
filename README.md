# LastCase

LastCase — учебное веб-приложение для изучения SQL на примере детективных расследований. Игрок изучает схему базы, выполняет запросы, сопоставляет улики и называет виновного. Авторы могут создавать дела на своих данных и отправлять их на проверку администратору.

## Запуск

- [Полная установка в Windows](docs/deployment.md) — сайт, Runner и две базы PostgreSQL. Для уже настроенного проекта см. [повторный запуск](docs/deployment.md#restart).
- [Попробовать без Docker](docs/deployment.md#demo) — пройти встроенное дело в гостевом режиме с PGlite.

## Документация

| Раздел | Материалы |
|---|---|
| Требования | [Техническое задание](docs/specification/tz.md) · [XML](docs/specification/tz.xml) · [DTD](docs/specification/tz.dtd) · [План развития](ROADMAP.md) |
| Аналитика | [ER-диаграммы](docs/analytics/er-diagram.md) · [Пользовательские истории и критерии приёмки](docs/analytics/user-stories.md) |
| Работа с сайтом | [Руководство пользователя](docs/user-guide.md) |
| Разработка | [API и MCP](docs/api.md) · [Транзакции](docs/transactions.md) · [Миграции](docs/deployment.md#migrations) |
| Проверки | [Тесты и тестовые данные](docs/testing.md) |

## Структура проекта

| Каталог | Содержимое |
|---|---|
| [apps/web](apps/web) | Сайт на Next.js и TypeScript, мастерская автора, администрирование и MCP |
| [services/runner](services/runner) | Сервис на Fastify для проверки и выполнения SQL-запросов игрока |
| [packages/shared](packages/shared) | Общие типы, формат запросов и ответов, проверка ответов игрока |
| [db/meta/migrations](db/meta/migrations) | Миграции базы `lastcase_meta` для учётных записей и авторских дел |
| [db/cases/init](db/cases/init) | Создание роли `player` и настройка прав в базе `cases` |
| [cases](cases) | Сюжеты, этапы расследований, SQL-скрипты загрузки данных и тестовая схема |
