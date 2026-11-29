import type { CaseManifest } from "@lastcase/shared";

// TODO: заменить на данные из мета-БД, когда будет API.
// Здесь полные кейсы с секретами — наружу отдаём только через toPublicCase().
// Данные кейса лежат в cases/<slug>/seed.sql.
export const mockCases: CaseManifest[] = [
  {
    slug: "last-commit",
    caseNumber: "1",
    title: "Последний коммит",
    brief:
      "В офисе IT-компании «НоваТех» утром 15 марта в Переговорной Б найден мёртвым senior-разработчик Артём Кузнецов. Последний раз его видели накануне вечером. В базе компании есть всё: сотрудники, проходы по картам, встречи, переписка и платежи.",
    tagline: "Вечером — встреча в переговорной. Утром — тело. Турникеты помнят, кто приходил.",
    incident: { date: "14–15 марта", place: "НоваТех, Переговорная Б" },
    goal: "Назовите убийцу",
    coverImage: "/assets/building.webp",
    difficulty: 2,
    topics: ["WHERE", "JOIN", "ORDER BY", "LIKE"],
    estimatedMinutes: 25,
    schema: [
      {
        name: "employees",
        description: "Сотрудники компании",
        columns: [
          { name: "id", type: "int" },
          { name: "full_name", type: "text" },
          { name: "department_id", type: "int", references: "departments.id" },
          { name: "position", type: "text" },
          { name: "hire_date", type: "date" },
          { name: "email", type: "text" },
          { name: "salary", type: "int" },
        ],
      },
      {
        name: "departments",
        description: "Отделы",
        columns: [
          { name: "id", type: "int" },
          { name: "name", type: "text" },
        ],
      },
      {
        name: "access_logs",
        description: "Проходы по картам доступа",
        columns: [
          { name: "id", type: "int" },
          { name: "employee_id", type: "int", references: "employees.id" },
          { name: "room", type: "text" },
          { name: "direction", type: "text" },
          { name: "logged_at", type: "timestamp" },
        ],
      },
      {
        name: "meetings",
        description: "Встречи в календаре",
        columns: [
          { name: "id", type: "int" },
          { name: "organizer_id", type: "int", references: "employees.id" },
          { name: "room", type: "text" },
          { name: "title", type: "text" },
          { name: "starts_at", type: "timestamp" },
          { name: "duration_min", type: "int" },
        ],
      },
      {
        name: "messages",
        description: "Корпоративный мессенджер",
        columns: [
          { name: "id", type: "int" },
          { name: "sender_id", type: "int", references: "employees.id" },
          { name: "receiver_id", type: "int", references: "employees.id" },
          { name: "sent_at", type: "timestamp" },
          { name: "body", type: "text" },
        ],
      },
      {
        name: "payments",
        description: "Входящие платежи сотрудникам",
        columns: [
          { name: "id", type: "int" },
          { name: "employee_id", type: "int", references: "employees.id" },
          { name: "sender", type: "text" },
          { name: "amount", type: "numeric" },
          { name: "paid_at", type: "timestamp" },
          { name: "purpose", type: "text" },
        ],
      },
    ],
    stages: [
      {
        id: 1,
        title: "Пропуск",
        question: "В какую комнату Артём Кузнецов прошёл по карте последним?",
        check: "value",
        answer: "Переговорная Б|переговорная б",
        referenceSql:
          "SELECT a.room FROM access_logs a JOIN employees e ON e.id = a.employee_id WHERE e.full_name = 'Артём Кузнецов' ORDER BY a.logged_at DESC LIMIT 1",
        hints: [
          "Проходы хранятся в access_logs, а имена — в employees.",
          "Соедини таблицы по employee_id и отфильтруй по имени жертвы.",
          "ORDER BY logged_at DESC LIMIT 1 покажет самый последний проход.",
        ],
        evidence: {
          title: "Пропуск сотрудника",
          description: "Карта Артёма: последний проход — Переговорная Б, 21:37.",
          image: "/assets/badge.webp",
        },
      },
      {
        id: 2,
        title: "Логи входов",
        question: "Кто ещё заходил в Переговорную Б вечером 14 марта после 21:00?",
        check: "value",
        answer: "Игорь Лебедев|лебедев",
        referenceSql:
          "SELECT e.full_name FROM access_logs a JOIN employees e ON e.id = a.employee_id WHERE a.room = 'Переговорная Б' AND a.logged_at >= '2026-03-14 21:00'",
        hints: [
          "Снова access_logs, но фильтр теперь по комнате.",
          "Добавь условие по времени: logged_at >= '2026-03-14 21:00'.",
          "В результате будет жертва и ещё один человек.",
        ],
        evidence: {
          title: "Логи входов",
          description: "Карта Игоря Лебедева открыла Переговорную Б в 21:41 — через 4 минуты после Артёма.",
        },
      },
      {
        id: 3,
        title: "Переписка",
        question: "Во сколько Артём написал Лебедеву о том, что знает про слив кода?",
        check: "value",
        answer: "20:52|20:52:31",
        referenceSql: "SELECT sent_at, body FROM messages WHERE sender_id = 7 AND receiver_id = 12",
        hints: [
          "Сообщения лежат в messages, отправитель — sender_id.",
          "Узнай id Артёма и Лебедева в employees.",
          "Можно искать по тексту: body ILIKE '%слива%'. Ответ — время в формате ЧЧ:ММ.",
        ],
        evidence: {
          title: "Переписка в мессенджере",
          description: "20:52 — «Я знаю, кто сливает наш код „Вектору“. Обсудим в 21:30 в Переговорной Б».",
        },
      },
      {
        id: 4,
        title: "Деньги",
        question: "От какой компании Лебедев получил подозрительный перевод?",
        check: "value",
        answer: "ООО Вектор|вектор|ооо «вектор»",
        referenceSql:
          "SELECT sender, amount FROM payments WHERE employee_id = 12 AND sender <> 'ООО «НоваТех»'",
        hints: [
          "Смотри таблицу payments.",
          "Зарплату платит ООО «НоваТех» — отфильтруй всех остальных отправителей.",
          "Отсортируй по amount DESC.",
        ],
        evidence: {
          title: "Финансовые операции",
          description: "2 марта Лебедев получил 500 000 ₽ от ООО «Вектор» — прямого конкурента.",
        },
      },
      {
        id: 5,
        title: "Убийца",
        question: "Кто убил Артёма Кузнецова?",
        check: "value",
        answer: "Игорь Лебедев|лебедев",
        referenceSql: "-- вывод из всех улик",
        hints: [
          "Кто был в комнате вместе с жертвой?",
          "У кого был мотив скрыть утечку?",
          "Сопоставь вход в 21:41 и перевод от «Вектора».",
        ],
        evidence: {
          title: "Отчёт о деле",
          description: "Лебедев продавал код «Вектору». Артём узнал — и не дожил до утра.",
        },
      },
    ],
  },
];

export function getMockCase(slug: string): CaseManifest | undefined {
  return mockCases.find((c) => c.slug === slug);
}
