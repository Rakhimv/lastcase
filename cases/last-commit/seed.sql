-- Дело №1 «Последний коммит». Компания «НоваТех». Схема + сюжетные строки + шум.
-- Шум детерминированный (setseed), чтобы ответы всегда сходились.
SELECT setseed(0.42);

CREATE TABLE departments (
  id   int PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE employees (
  id            int PRIMARY KEY,
  full_name     text NOT NULL,
  department_id int REFERENCES departments(id),
  position      text,
  hire_date     date,
  email         text,
  salary        int
);

CREATE TABLE access_logs (
  id          serial PRIMARY KEY,
  employee_id int REFERENCES employees(id),
  room        text,
  direction   text,          -- 'in' / 'out'
  logged_at   timestamp
);

CREATE TABLE meetings (
  id           serial PRIMARY KEY,
  organizer_id int REFERENCES employees(id),
  room         text,
  title        text,
  starts_at    timestamp,
  duration_min int
);

CREATE TABLE messages (
  id          serial PRIMARY KEY,
  sender_id   int REFERENCES employees(id),
  receiver_id int REFERENCES employees(id),
  sent_at     timestamp,
  body        text
);

CREATE TABLE payments (
  id          serial PRIMARY KEY,
  employee_id int REFERENCES employees(id),
  sender      text,
  amount      numeric(12,2),
  paid_at     timestamp,
  purpose     text
);

INSERT INTO departments VALUES
  (1, 'IT'), (2, 'Аналитика'), (3, 'Маркетинг'), (4, 'Финансы'), (5, 'HR'), (6, 'Безопасность');

-- ===== Сотрудники: 60 человек =====
INSERT INTO employees
SELECT i,
  CASE WHEN random() < 0.5
    THEN (ARRAY['Иван','Алексей','Дмитрий','Павел','Максим','Сергей','Николай','Андрей','Егор','Михаил'])[1 + floor(random()*10)::int]
      || ' ' || (ARRAY['Петров','Волков','Иванов','Новиков','Смирнов','Морозов','Попов','Соколов','Орлов','Зайцев'])[1 + floor(random()*10)::int]
    ELSE (ARRAY['Мария','Анна','Екатерина','Ольга','Наталья','Елена','Дарья','Алина','Ксения','Юлия'])[1 + floor(random()*10)::int]
      || ' ' || (ARRAY['Петрова','Волкова','Иванова','Новикова','Смирнова','Морозова','Попова','Соколова','Орлова','Зайцева'])[1 + floor(random()*10)::int]
  END,
  1 + floor(random()*6)::int,
  (ARRAY['Специалист','Старший специалист','Менеджер','Ведущий специалист','Стажёр'])[1 + floor(random()*5)::int],
  date '2019-01-01' + floor(random()*2500)::int,
  'emp' || lpad(i::text, 3, '0') || '@novatech.ru',
  (70 + floor(random()*90)::int) * 1000
FROM generate_series(1, 60) i;

-- сюжетные сотрудники
UPDATE employees SET full_name = 'Артём Кузнецов', department_id = 1, position = 'Senior-разработчик',
  hire_date = '2021-04-12', email = 'a.kuznetsov@novatech.ru', salary = 210000 WHERE id = 7;
UPDATE employees SET full_name = 'Игорь Лебедев', department_id = 1, position = 'Тимлид',
  hire_date = '2020-02-03', email = 'i.lebedev@novatech.ru', salary = 260000 WHERE id = 12;
UPDATE employees SET full_name = 'Сергей Громов', department_id = 6, position = 'Охранник',
  email = 's.gromov@novatech.ru' WHERE id = 25;

-- ===== Проходы по картам: шум за 2–14 марта, только рабочие часы =====
INSERT INTO access_logs (employee_id, room, direction, logged_at)
SELECT e.id, 'Главный вход', 'in', date_trunc('second', d + interval '8 hours' + random() * interval '2 hours')
FROM employees e, generate_series(timestamp '2026-03-02', timestamp '2026-03-14', interval '1 day') d
WHERE extract(isodow FROM d) < 6
  AND NOT (e.id IN (7, 12) AND d = timestamp '2026-03-14');

INSERT INTO access_logs (employee_id, room, direction, logged_at)
SELECT e.id,
  (ARRAY['Опенспейс','Переговорная А','Переговорная Б','Кухня','Серверная','Архив'])[1 + floor(random()*6)::int],
  'in',
  date_trunc('second', d + interval '10 hours' + random() * interval '8 hours')
FROM employees e,
     generate_series(timestamp '2026-03-02', timestamp '2026-03-14', interval '1 day') d,
     generate_series(1, 3) k
WHERE extract(isodow FROM d) < 6
  AND random() < 0.7
  AND NOT (e.id IN (7, 12) AND d = timestamp '2026-03-14');

INSERT INTO access_logs (employee_id, room, direction, logged_at)
SELECT e.id, 'Главный вход', 'out', date_trunc('second', d + interval '17 hours' + random() * interval '150 minutes')
FROM employees e, generate_series(timestamp '2026-03-02', timestamp '2026-03-14', interval '1 day') d
WHERE extract(isodow FROM d) < 6
  AND NOT (e.id IN (7, 12) AND d = timestamp '2026-03-14');

-- сюжет: вечер 14 марта
INSERT INTO access_logs (employee_id, room, direction, logged_at) VALUES
  (7,  'Главный вход',   'in',  '2026-03-14 09:02:11'),
  (12, 'Главный вход',   'in',  '2026-03-14 08:55:40'),
  (7,  'Опенспейс',      'in',  '2026-03-14 09:05:03'),
  (12, 'Опенспейс',      'in',  '2026-03-14 09:01:27'),
  (25, 'Главный вход',   'in',  '2026-03-14 20:00:05'),
  (25, 'Серверная',      'in',  '2026-03-14 21:10:44'),
  (7,  'Переговорная Б', 'in',  '2026-03-14 21:37:02'),
  (12, 'Переговорная Б', 'in',  '2026-03-14 21:41:19'),
  (12, 'Главный вход',   'out', '2026-03-14 22:14:56'),
  (25, 'Главный вход',   'out', '2026-03-15 08:00:12');

-- ===== Встречи =====
INSERT INTO meetings (organizer_id, room, title, starts_at, duration_min)
SELECT 1 + floor(random()*60)::int,
  (ARRAY['Переговорная А','Переговорная Б','Zoom'])[1 + floor(random()*3)::int],
  (ARRAY['Планёрка','Ретро','Демо спринта','Синк с маркетингом','1:1','Бюджет Q2','Найм','Архитектура'])[1 + floor(random()*8)::int],
  timestamp '2026-03-02 09:00' + floor(random()*13)::int * interval '1 day' + floor(random()*9)::int * interval '1 hour',
  (ARRAY[30, 45, 60, 90])[1 + floor(random()*4)::int]
FROM generate_series(1, 220);

INSERT INTO meetings (organizer_id, room, title, starts_at, duration_min) VALUES
  (12, 'Переговорная Б', 'Код-ревью', '2026-03-14 21:30', 30);

-- ===== Переписка =====
INSERT INTO messages (sender_id, receiver_id, sent_at, body)
SELECT 1 + floor(random()*60)::int, 1 + floor(random()*60)::int,
  date_trunc('second', timestamp '2026-03-02 09:00' + floor(random()*13)::int * interval '1 day' + random() * interval '11 hours'),
  (ARRAY['Привет! Глянь задачу в трекере','Созвон в 15:00 в силе?','Скинул отчёт на почту','Кто взял ключ от Переговорной А?',
         'Обед в 13?','Релиз переносим на пятницу','Спасибо!','Посмотри ПР, пожалуйста','Я сегодня из дома','Кофемашина опять сломалась',
         'Можешь подменить на планёрке?','Ок','Договорились','Цифры по бюджету сходятся','Кто-нибудь видел мою зарядку?'])[1 + floor(random()*15)::int]
FROM generate_series(1, 1500);

INSERT INTO messages (sender_id, receiver_id, sent_at, body) VALUES
  (7,  12, '2026-03-14 20:52:31', 'Игорь, я знаю, кто сливает наш код «Вектору». Давай обсудим в 21:30 в Переговорной Б.'),
  (12, 7,  '2026-03-14 20:58:05', 'Хорошо. Никому пока не говори.'),
  (7,  25, '2026-03-14 21:20:40', 'Сергей, если я завтра не выйду на связь — проверь логи.');

-- ===== Платежи =====
INSERT INTO payments (employee_id, sender, amount, paid_at, purpose)
SELECT e.id, 'ООО «НоваТех»', e.salary, make_timestamp(2026, m, 5, 12, 0, 0), 'Зарплата'
FROM employees e, generate_series(1, 3) m;

INSERT INTO payments (employee_id, sender, amount, paid_at, purpose)
SELECT 1 + floor(random()*60)::int, 'ООО «НоваТех»', (10 + floor(random()*50)::int) * 1000,
  timestamp '2026-01-20' + floor(random()*50)::int * interval '1 day', 'Премия'
FROM generate_series(1, 40);

INSERT INTO payments (employee_id, sender, amount, paid_at, purpose) VALUES
  (31, 'ИП Смирнов',    45000,  '2026-02-11 10:15', 'Аренда парковки'),
  (12, 'ООО «Вектор»', 500000, '2026-03-02 14:20', 'Консультационные услуги'),
  (44, 'Сбербанк',      3200,   '2026-03-01 09:00', 'Кэшбэк');
