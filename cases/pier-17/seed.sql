-- Дело №3 «Пирс 17». Схема + сюжетные строки + шум.
-- Сюжетный контейнер и счета 301–304 в шум не попадают.
SELECT setseed(0.73);

CREATE TABLE companies (
  id            int PRIMARY KEY,
  name          text NOT NULL,
  director      text,
  registered_at date
);
CREATE TABLE containers (
  code             text PRIMARY KEY,
  owner_company_id int REFERENCES companies(id),
  cargo            text,
  declared_value   numeric(12,2)
);
CREATE TABLE weighings (
  id             serial PRIMARY KEY,
  container_code text REFERENCES containers(code),
  weight_kg      int,
  weighed_at     timestamp
);
CREATE TABLE workers (
  id        int PRIMARY KEY,
  full_name text NOT NULL,
  position  text,
  boss_id   int REFERENCES workers(id)
);
CREATE TABLE crane_moves (
  id             serial PRIMARY KEY,
  container_code text REFERENCES containers(code),
  operator_id    int REFERENCES workers(id),
  to_slot        text,
  moved_at       timestamp
);
CREATE TABLE accounts (
  id         int PRIMARY KEY,
  owner_name text NOT NULL
);
CREATE TABLE transfers (
  id           serial PRIMARY KEY,
  from_account int REFERENCES accounts(id),
  to_account   int REFERENCES accounts(id),
  amount       numeric(12,2),
  sent_at      timestamp
);

-- ===== Компании: исходно у каждой свой директор =====
INSERT INTO companies
SELECT i, 'ООО «' || (ARRAY['Вектра','Маяк','Гранит','Якорь','Сигнал','Прибой','Фарватер','Мол'])[1 + i % 8] || '-' || i || '»',
  (ARRAY['Иван','Алексей','Дмитрий','Максим','Сергей','Андрей','Егор','Михаил'])[1 + i % 8] || ' ' ||
  (ARRAY['Петров','Волков','Иванов','Новиков','Морозов','Попов','Соколов'])[1 + i % 7],
  date '2012-01-01' + floor(random()*4500)::int
FROM generate_series(1, 48) i;
INSERT INTO companies VALUES
  (60, 'ООО «Норд-Фрахт»', 'Вера Ланская', '2015-06-02'),
  (61, 'ООО «Балтрейд»',   'Вера Ланская', '2025-12-18'),
  (62, 'ООО «Портсервис»', 'Игнат Чернов', '2009-03-11');

-- ложный след: ещё несколько директоров с двумя компаниями
UPDATE companies c SET director = d.director
FROM companies d WHERE d.id = c.id - 20 AND c.id IN (24, 29, 33, 38, 41);

-- ===== Контейнеры =====
INSERT INTO containers
SELECT (ARRAY['MSKU','TRLU','CMAU','HLXU'])[1 + i % 4] || '-' || (3000000 + i * 7919)::text,
  1 + floor(random()*48)::int,
  (ARRAY['Кофе','Мебель','Запчасти','Ткани','Плитка','Электроника'])[1 + floor(random()*6)::int],
  (20 + floor(random()*300)::int) * 1000
FROM generate_series(1, 400) i;
INSERT INTO containers VALUES ('TRLU-4471908', 60, 'Электроника', 2000000);

-- ===== Взвешивания: разброс ±40 кг =====
INSERT INTO weighings (container_code, weight_kg, weighed_at)
SELECT c.code, c.base + floor(random()*80)::int - 40,
  date_trunc('second', timestamp '2026-03-25 06:00' + k * interval '3 days' + random() * interval '40 hours')
FROM (SELECT code, 14000 + floor(random()*12000)::int AS base FROM containers WHERE code <> 'TRLU-4471908') c,
     generate_series(0, 6) k;
INSERT INTO weighings (container_code, weight_kg, weighed_at) VALUES
  ('TRLU-4471908', 24180, '2026-04-05 11:30:00'),
  ('TRLU-4471908', 24195, '2026-04-08 18:20:00'),
  ('TRLU-4471908', 17660, '2026-04-09 07:05:00'),
  ('TRLU-4471908', 17652, '2026-04-11 15:45:00');

-- ===== Бригады: 6 независимых глав, 18 бригадиров, 72 работника =====
INSERT INTO workers VALUES
  (1, 'Захар Мельник', 'Глава бригады', NULL), (2, 'Степан Руднев', 'Глава бригады', NULL),
  (3, 'Роман Тихий',   'Глава бригады', NULL), (4, 'Фёдор Лапин',   'Глава бригады', NULL),
  (5, 'Глеб Аксёнов',  'Глава бригады', NULL), (6, 'Юрий Самойлов', 'Глава бригады', NULL);
INSERT INTO workers
SELECT i,
  (ARRAY['Иван','Алексей','Дмитрий','Максим','Сергей','Андрей','Егор','Михаил'])[1 + floor(random()*8)::int] || ' ' ||
  (ARRAY['Петров','Волков','Иванов','Новиков','Морозов','Попов','Соколов','Зайцев'])[1 + floor(random()*8)::int],
  CASE WHEN i <= 24 THEN 'Бригадир' ELSE (ARRAY['Крановщик','Стропальщик','Тальман'])[1 + i % 3] END,
  CASE WHEN i <= 24 THEN 1 + i % 6 ELSE 7 + (i * 5) % 18 END
FROM generate_series(7, 96) i;
UPDATE workers SET boss_id = 3 WHERE id = 12;
UPDATE workers SET full_name = 'Семён Гуляев', position = 'Крановщик', boss_id = 12 WHERE id = 37;

-- ===== Краны =====
INSERT INTO crane_moves (container_code, operator_id, to_slot, moved_at)
SELECT c.code, 25 + floor(random()*72)::int,
  chr(65 + floor(random()*6)::int) || '-' || (1 + floor(random()*40)::int),
  date_trunc('second', timestamp '2026-03-25 06:00' + random() * interval '22 days')
FROM containers c, generate_series(1, 8)
WHERE c.code <> 'TRLU-4471908';
INSERT INTO crane_moves (container_code, operator_id, to_slot, moved_at) VALUES
  ('TRLU-4471908', 52, 'B-12', '2026-04-05 10:48:00'),
  ('TRLU-4471908', 61, 'C-03', '2026-04-08 16:05:00'),
  ('TRLU-4471908', 37, 'F-40', '2026-04-09 02:14:00'),
  ('TRLU-4471908', 44, 'C-03', '2026-04-10 09:30:00');

-- ===== Счета: 1–96 работники, 200 порт, 301–304 сюжет, 401–448 компании =====
INSERT INTO accounts SELECT id, full_name FROM workers;
INSERT INTO accounts VALUES (200, 'ООО «Портсервис»'),
  (301, 'ООО «Балтрейд»'), (302, 'ИП Кораблёв'), (303, 'ИП Дымов'), (304, 'ИП Журавская');
INSERT INTO accounts SELECT 400 + id, name FROM companies WHERE id <= 48;

-- зарплаты и мелкие переводы между работниками
INSERT INTO transfers (from_account, to_account, amount, sent_at)
SELECT 200, w.id, 60000 + floor(random()*50)::int * 1000, timestamp '2026-04-10 12:00' + w.id * interval '1 second'
FROM workers w;
INSERT INTO transfers (from_account, to_account, amount, sent_at)
SELECT a, b, 500 + floor(random()*300)::int * 100, date_trunc('second', timestamp '2026-03-20' + random() * interval '28 days')
FROM (SELECT 1 + floor(random()*96)::int AS a, 1 + floor(random()*96)::int AS b FROM generate_series(1, 4000)) x
WHERE a <> b;
-- расчёты между компаниями
INSERT INTO transfers (from_account, to_account, amount, sent_at)
SELECT a, b, 50000 + floor(random()*900)::int * 1000, date_trunc('second', timestamp '2026-03-20' + random() * interval '28 days')
FROM (SELECT 401 + floor(random()*48)::int AS a, 401 + floor(random()*48)::int AS b FROM generate_series(1, 1200)) x
WHERE a <> b;
-- сюжет: цепочка, каждый посредник оставляет себе 2%
INSERT INTO transfers (from_account, to_account, amount, sent_at) VALUES
  (301, 302, 500000.00, '2026-04-10 09:12:00'),
  (302, 303, 490000.00, '2026-04-10 18:40:00'),
  (303, 304, 480200.00, '2026-04-11 14:05:00'),
  (304, 3,   470596.00, '2026-04-12 10:27:00');
