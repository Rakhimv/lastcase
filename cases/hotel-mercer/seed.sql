-- Дело №2 «Ночь в отеле „Мерсер“». Схема + сюжетные строки + шум.
-- Сюжетные номера (1208, 1410) и карта M-0417 в шум не попадают.
SELECT setseed(0.17);

CREATE TABLE staff (
  id        int PRIMARY KEY,
  full_name text NOT NULL,
  position  text,
  shift     text
);
CREATE TABLE guests (
  id        serial PRIMARY KEY,
  full_name text NOT NULL,
  room      text,
  check_in  date,
  check_out date,
  city      text
);
CREATE TABLE keycards (
  card_no     text PRIMARY KEY,
  issued_to   text,
  holder_type text,           -- 'гость' / 'персонал'
  issued_at   timestamp,
  status      text            -- 'активна' / 'сдана' / 'утеряна'
);
CREATE TABLE keycard_log (
  id        serial PRIMARY KEY,
  card_no   text REFERENCES keycards(card_no),
  room      text,
  opened_at timestamp
);
CREATE TABLE security_reports (
  id          serial PRIMARY KEY,
  author      text,
  reported_at timestamp,
  body        text
);

-- ===== Персонал =====
INSERT INTO staff
SELECT i,
  (ARRAY['Анна','Ольга','Елена','Юлия','Дарья','Нина','Алина','Ксения'])[1 + floor(random()*8)::int] || ' ' ||
  (ARRAY['Петрова','Волкова','Иванова','Новикова','Морозова','Попова','Соколова','Зайцева'])[1 + floor(random()*8)::int],
  (ARRAY['Горничная','Портье','Официант','Консьерж','Администратор'])[1 + floor(random()*5)::int],
  (ARRAY['день','вечер','ночь'])[1 + floor(random()*3)::int]
FROM generate_series(1, 50) i;
UPDATE staff SET full_name = 'Мария Орлова', position = 'Горничная', shift = 'вечер' WHERE id = 8;
UPDATE staff SET full_name = 'Павел Рощин',  position = 'Бармен',    shift = 'вечер' WHERE id = 17;
UPDATE staff SET full_name = 'Глеб Савин',   position = 'Охранник',  shift = 'ночь'  WHERE id = 21;

-- ===== Гости =====
INSERT INTO guests (full_name, room, check_in, check_out, city)
SELECT
  (ARRAY['Иван','Алексей','Дмитрий','Максим','Сергей','Андрей','Егор','Михаил'])[1 + floor(random()*8)::int] || ' ' ||
  (ARRAY['Петров','Волков','Иванов','Новиков','Морозов','Попов','Соколов','Зайцев'])[1 + floor(random()*8)::int],
  r.room, d.day, d.day + 1 + floor(random()*3)::int,
  (ARRAY['Москва','Казань','Минск','Ташкент','Рига','Самара'])[1 + floor(random()*6)::int]
FROM (SELECT (f * 100 + n)::text AS room FROM generate_series(2, 15) f, generate_series(1, 20) n) r,
     (SELECT date '2026-01-30' + k * 4 AS day FROM generate_series(0, 6) k) d
WHERE r.room NOT IN ('1208', '1410');

INSERT INTO guests (full_name, room, check_in, check_out, city) VALUES
  ('Олег Мартынов',    '1208', '2026-02-10', '2026-02-14', 'Москва'),
  ('Эльза Вернер',     '1208', '2026-02-18', '2026-02-23', 'Вена'),
  ('Тимур Ахмедов',    '1410', '2026-02-11', '2026-02-15', 'Ташкент'),
  ('Ирина Белова',     '1410', '2026-02-16', '2026-02-19', 'Самара'),
  ('Леонид Краевский', '1410', '2026-02-19', '2026-02-22', 'Рига'),
  ('Жанна Котова',     '1410', '2026-02-22', '2026-02-25', 'Минск');

-- ===== Карты =====
INSERT INTO keycards
SELECT 'G-' || lpad(g.id::text, 4, '0'), g.full_name, 'гость', g.check_in + time '14:00',
       CASE WHEN g.check_out <= date '2026-02-20' THEN 'сдана' ELSE 'активна' END
FROM guests g;
INSERT INTO keycards
SELECT 'M-' || lpad((400 + s.id)::text, 4, '0'), s.full_name, 'персонал', timestamp '2026-01-10 09:00',
       CASE WHEN s.id = 17 THEN 'утеряна' ELSE 'активна' END
FROM staff s;

-- ===== Журнал дверей: шум =====
INSERT INTO keycard_log (card_no, room, opened_at)
SELECT 'G-' || lpad(g.id::text, 4, '0'), g.room,
       date_trunc('second', g.check_in + time '14:00' + random() * ((g.check_out - g.check_in) * interval '22 hours'))
FROM guests g, generate_series(1, 5)
WHERE g.room NOT IN ('1208', '1410');
INSERT INTO keycard_log (card_no, room, opened_at)
SELECT 'M-' || lpad((401 + floor(random()*50)::int)::text, 4, '0'),
       ((2 + floor(random()*14)::int) * 100 + 1 + floor(random()*20)::int)::text,
       date_trunc('second', timestamp '2026-02-01' + random() * interval '22 days')
FROM generate_series(1, 2500);
DELETE FROM keycard_log WHERE card_no = 'M-0417' OR room IN ('1208', '1410');

-- бармен пользовался своей картой до 18 февраля
INSERT INTO keycard_log (card_no, room, opened_at)
SELECT 'M-0417', (ARRAY['Бар','Кладовая бара','Раздевалка'])[1 + k % 3], timestamp '2026-02-02 16:05:12' + k * interval '17 hours'
FROM generate_series(0, 23) k;

-- сюжет
INSERT INTO keycard_log (card_no, room, opened_at)
SELECT k.card_no, v.room, v.at::timestamp
FROM (VALUES
  ('Эльза Вернер',     '1208', '2026-02-19 23:10:40'),
  ('Эльза Вернер',     '1208', '2026-02-20 19:02:17'),
  ('Мария Орлова',     '1208', '2026-02-20 23:38:05'),
  ('Эльза Вернер',     '1208', '2026-02-20 23:52:31'),
  ('Тимур Ахмедов',    '1410', '2026-02-12 20:15:00'),
  ('Ирина Белова',     '1410', '2026-02-17 18:40:22'),
  ('Леонид Краевский', '1410', '2026-02-19 15:21:09'),
  ('Леонид Краевский', '1410', '2026-02-20 18:30:44')
) AS v(who, room, at)
JOIN keycards k ON k.issued_to = v.who;
INSERT INTO keycard_log (card_no, room, opened_at) VALUES
  ('M-0417', '1208', '2026-02-20 22:56:13'),
  ('M-0417', '1410', '2026-02-20 23:18:47');

-- ===== Рапорты =====
INSERT INTO security_reports (author, reported_at, body)
SELECT s.full_name,
  date_trunc('second', timestamp '2026-02-01' + random() * interval '22 days'),
  (ARRAY['Обход этажа, всё спокойно','Гость жаловался на шум','Заменил лампу в коридоре','Найден зонт, сдан на стойку',
         'Лифт №2 остановился, вызвал мастера','Гость забыл ключ, личность проверена','Сработал датчик дыма, ложная тревога'])[1 + floor(random()*7)::int]
FROM generate_series(1, 900) k JOIN staff s ON s.id = 1 + k % 50;
INSERT INTO security_reports (author, reported_at, body) VALUES
  ('Глеб Савин',   '2026-02-20 23:58:00', 'Гостья из 1208 подтвердила: пропало колье «Северная звезда».'),
  ('Глеб Савин',   '2026-02-21 00:20:00', 'Осмотрел 1208 вместе с полицией, колье не найдено.'),
  ('Павел Рощин',  '2026-02-19 21:15:00', 'Потерял служебную карту, скорее всего в баре. Прошу заблокировать.'),
  ('Глеб Савин',   '2026-02-20 22:03:00', 'На 12 этаже пропала картинка с камер. Вызвал техника.'),
  ('Глеб Савин',   '2026-02-20 23:31:00', 'Камеры на 12 этаже снова работают.'),
  ('Мария Орлова', '2026-02-20 23:41:00', 'Номер 1208: футляр открыт, колье нет. Замок цел.');
