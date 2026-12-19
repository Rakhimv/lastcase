# Локальное развёртывание LastCase

Команды рассчитаны на PowerShell в Windows. Выполняются из корня репозитория. Для уже настроенного проекта перейдите к [повторному запуску](#restart).

## 1. Что потребуется

Установите Git, Node.js 22 или 24 и Docker Desktop с Docker Compose. Запустите Docker Desktop. Для сайта, Runner и двух баз нужны свободные порты 3000, 4001, 5433 и 5434.

Проверьте установку. Если pnpm отсутствует, выполните `npm.cmd install --global pnpm@10.28.0`.

```powershell
node --version
pnpm.cmd --version
docker compose version
```

## 2. Установка зависимостей

Если проект ещё не скачан, выполните в родительской папке:

```powershell
git clone https://github.com/Rakhimv/lastcase.git
Set-Location lastcase
```

Установите зависимости всех частей проекта:

```powershell
pnpm.cmd install --frozen-lockfile
```

## 3. Настройка подключения

Создайте недостающие файлы настроек:

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
if (!(Test-Path services/runner/.env)) {
    Copy-Item services/runner/.env.example services/runner/.env
}
```

Перед первым созданием баз замените три значения `change-me` в корневом `.env` разными паролями. Чтобы избежать экранирования в URL, можно использовать длинные случайные строки из латинских букв и цифр.

| Переменная в корневом `.env` | Где повторить значение |
|---|---|
| `META_POSTGRES_PASSWORD` | В `apps/web/.env.local` под тем же именем |
| `CASES_PLAYER_PASSWORD` | В `services/runner/.env` в поле `PGPASSWORD` |
| `CASES_POSTGRES_PASSWORD` | В `services/runner/.env` вместо `change-me` внутри `CASES_ADMIN_URL` |

Создайте или дополните `apps/web/.env.local`. Вместо `<пароль>` подставьте значение без угловых скобок.

```dotenv
RUNNER_URL=http://127.0.0.1:4001
META_DB_HOST=127.0.0.1
META_DB_PORT=5434
META_DB_NAME=lastcase_meta
META_DB_USER=lastcase
META_POSTGRES_PASSWORD=<пароль>
```

Не добавляйте файлы с паролями в Git. Если базы уже созданы, используйте действующие пароли. Изменение `.env` само по себе не меняет их в PostgreSQL.

## 4. Создание баз и таблиц

```powershell
pnpm.cmd db:up
pnpm.cmd db:migrate
pnpm.cmd db:status
```

Docker Compose запускает два экземпляра PostgreSQL 16. Структура таблиц и связи показаны на [ER-диаграммах](analytics/er-diagram.md).

| База | Порт | Содержимое |
|---|---|---|
| `lastcase_meta` | 5434 | Пользователи, сеансы, токены, авторские дела, этапы и подсказки |
| `cases` | 5433 | Учебные таблицы каждого расследования в отдельной схеме |

Миграции из `db/meta/migrations` обновляют только `lastcase_meta`. После успешной установки `db:status` показывает «Ожидают применения: 0». При первом создании базы `cases` скрипт из `db/cases/init` создаёт роль `player` для запросов игрока.

## 5. Загрузка начальных данных

**Выполните загрузку один раз на новой базе.** При повторной загрузке `cases:load` удаляет выбранные схемы вместе с их содержимым и создаёт их заново. Без аргументов команда обрабатывает все дела и тестовую схему.

```powershell
pnpm.cmd --filter runner cases:load
pnpm.cmd --filter runner cases:validate
```

В каждой папке `cases/<slug>` встроенного дела файл `case.json` описывает сюжет и этапы, а `seed.sql` создаёт таблицы и заполняет их данными. Загрузчик выдаёт роли `player` доступ на чтение.

В базе `cases` появятся схемы `case_hotel-mercer`, `case_last-broadcast`, `case_last-commit` и `case_pier-17`. Для API-тестов загружается `case_test` из `cases/test/schema.sql` и `story.sql`. Схема `public` может оставаться пустой.

Проверка сверяет таблицы с описанием дел и выполняет эталонные запросы для 20 этапов. Ожидаемый результат — «Все кейсы решаемы». Проверку можно повторять без перезагрузки данных.

## 6. Запуск и проверка

В первом терминале запустите Runner:

```powershell
pnpm.cmd --filter runner dev
```

Во втором терминале из корня проекта проверьте Runner и запустите сайт:

```powershell
Invoke-RestMethod http://127.0.0.1:4001/health
pnpm.cmd dev
```

Runner должен вернуть `status` со значением `ok`. Откройте [Last Commit](http://localhost:3000/case/last-commit) и выполните в игровом редакторе запрос:

```sql
SELECT id, full_name FROM employees ORDER BY id LIMIT 3;
```

В результате должны появиться три сотрудника. Для проверки основной базы [зарегистрируйтесь](http://localhost:3000/register) и войдите в профиль. Для прохождения встроенных дел регистрация необязательна.

### Первый администратор (по необходимости)

После регистрации пользователь получает роль `author`. Для проверки модерации подключитесь в DBeaver к `lastcase_meta` на порту 5434 под пользователем `lastcase`. Замените адрес в запросе на почту своей зарегистрированной учётной записи:

```sql
UPDATE public.users
SET role = 'admin'
WHERE lower(email) = lower('admin@example.com')
RETURNING email, role;
```

Проверьте, что запрос вернул одну строку с нужным адресом и ролью `admin`. При ручном управлении транзакциями подтвердите изменения. Войдите заново и откройте [панель администратора](http://localhost:3000/admin).

<a id="restart"></a>

## 7. Остановка и повторный запуск

Остановите сайт и Runner сочетанием `Ctrl+C` в каждом терминале. Затем выполните `pnpm.cmd db:down`. Данные сохранятся в томах Docker.

Для следующего запуска выполните в первом терминале:

```powershell
pnpm.cmd db:up
pnpm.cmd db:status
```

Если есть ожидающие миграции, выполните `pnpm.cmd db:migrate`. Затем запустите `pnpm.cmd --filter runner dev` и во втором терминале `pnpm.cmd dev`. Повторно загружать дела не требуется.

<a id="demo"></a>

## Гостевой запуск без Docker

Если хотите только пройти встроенное дело, достаточно Node.js и pnpm. В свежей копии проекта без заданной переменной `RUNNER_URL` выполните из корня:

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd dev
```

Откройте [«Последний коммит»](http://localhost:3000/case/last-commit). Запросы выполняются в PGlite. Для регистрации, мастерской, администрирования и проверки Runner используйте полную установку из разделов 1–6.

<a id="migrations"></a>

## Обновление существующей базы

Перед обновлением базы с важными данными сделайте резервную копию. Для проверки состояния работающей `lastcase_meta` выполните `pnpm.cmd db:status`. Команда сверяет имена и контрольные суммы файлов с журналом `lastcase_admin.migrations`. Она не запускает Docker и не изменяет базу.

При отсутствии записей в журнале `db:status` сравнивает столбцы схемы `public` с версиями 001–011 в памяти PGlite. Команда `pnpm.cmd db:migrate` проводит такое сравнение в пробной схеме PostgreSQL и прерывает обновление, если структура неизвестна. Сравниваются имена, типы, обязательность столбцов и значения по умолчанию. Индексы, ограничения и содержимое таблиц при распознавании версии не проверяются.

**Миграция 011 меняет роль существующих игроков с `player` на `author`.** Если такие пользователи есть, скрипт сообщает их число и откатывает изменения. Только если вы хотите дать им права автора, выполните `pnpm.cmd db:migrate --promote-players`.

Команда `pnpm.cmd db:migrate` сама запускает контейнер `meta-db` и ждёт готовности PostgreSQL. Docker Desktop должен работать. Игровая база `cases` не изменяется.

Новые SQL-файлы добавляйте по порядку в [db/meta/migrations](../db/meta/migrations), например `012_example.sql`. Не редактируйте применённые файлы. Все новые миграции одного запуска и записи журнала фиксируются в [общей транзакции](transactions.md).
