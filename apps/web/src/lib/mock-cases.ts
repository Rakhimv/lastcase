import type { CaseManifest } from "@lastcase/shared";

// TODO: заменить на данные из мета-БД, когда будет API.
// Здесь полные кейсы с секретами — наружу отдаём только через toPublicCase().
export const mockCases: CaseManifest[] = [
  {
    slug: "hotel-night",
    caseNumber: "0427",
    title: "Ночь в отеле «Мерсер»",
    brief:
      "15 марта, 23:40. В номере 1208 найден мёртвым управляющий отеля Виктор Лане. Камеры на этаже были отключены с 22:00 до 23:30. В базе есть журнал ключ-карт, звонки с ресепшена и список гостей.",
    goal: "Назовите убийцу",
    difficulty: 1,
    topics: ["SELECT", "WHERE", "ORDER BY"],
    estimatedMinutes: 15,
    schema: [
      {
        name: "guests",
        description: "Гости отеля на ночь 15 марта",
        columns: [
          { name: "id", type: "int" },
          { name: "full_name", type: "text" },
          { name: "room", type: "text" },
          { name: "checked_in", type: "timestamptz" },
        ],
      },
      {
        name: "staff",
        description: "Персонал отеля",
        columns: [
          { name: "id", type: "int" },
          { name: "full_name", type: "text" },
          { name: "position", type: "text" },
          { name: "shift", type: "text" },
        ],
      },
      {
        name: "keycard_log",
        description: "Каждое открытие двери ключ-картой",
        columns: [
          { name: "id", type: "int" },
          { name: "card_owner_id", type: "int", references: "guests.id" },
          { name: "room", type: "text" },
          { name: "opened_at", type: "timestamptz" },
        ],
      },
      {
        name: "calls",
        description: "Звонки через ресепшен",
        columns: [
          { name: "id", type: "int" },
          { name: "from_room", type: "text" },
          { name: "to_room", type: "text" },
          { name: "called_at", type: "timestamptz" },
          { name: "duration_sec", type: "int" },
        ],
      },
      {
        name: "security_reports",
        description: "Рапорты охраны",
        columns: [
          { name: "id", type: "int" },
          { name: "staff_id", type: "int", references: "staff.id" },
          { name: "reported_at", type: "timestamptz" },
          { name: "text", type: "text" },
        ],
      },
    ],
    stages: [
      {
        id: 1,
        title: "Свидетель",
        question: "Кто первым вызвал охрану?",
        check: "value",
        answer: "Мария Соколова",
        referenceSql: "SELECT ... FROM security_reports ...",
        hints: ["Начни с рапортов охраны", "Отсортируй по времени", "ORDER BY reported_at LIMIT 1"],
        evidence: {
          title: "Рапорт охраны",
          description: "Горничная Мария Соколова в 23:12 слышала спор в 1208.",
        },
      },
      {
        id: 2,
        title: "Показания",
        question: "Кому звонили из 1208 перед смертью?",
        check: "value",
        answer: "1504",
        referenceSql: "SELECT ... FROM calls ...",
        hints: ["Таблица calls", "from_room = '1208'"],
        evidence: { title: "Звонок в 1504", description: "В 22:47 из 1208 был звонок в 1504, 4 минуты." },
      },
      {
        id: 3,
        title: "Ключ-карта",
        question: "Чья карта открыла 1208 после 22:00?",
        check: "value",
        answer: "Игорь Блейк",
        referenceSql: "SELECT ... FROM keycard_log JOIN guests ...",
        hints: ["keycard_log", "Нужен JOIN с guests", "opened_at > '2026-03-15 22:00'"],
        evidence: { title: "Журнал карт", description: "Карта гостя из 1504 открыла 1208 в 23:05." },
      },
      {
        id: 4,
        title: "Убийца",
        question: "Кто убийца?",
        check: "value",
        answer: "Игорь Блейк",
        referenceSql: "SELECT ...",
        hints: ["Сопоставь звонок и карту", "Один и тот же номер", "Гость из 1504"],
        evidence: { title: "Дело закрыто", description: "Игорь Блейк задолжал Лане $40 000." },
      },
    ],
  },
  {
    slug: "pier-17",
    caseNumber: "0512",
    title: "Пирс 17",
    brief:
      "Из контейнерного терминала пропал груз на $2 млн. Документы в порядке, охрана ничего не видела. Банковские переводы говорят больше, чем люди.",
    goal: "Найдите заказчика",
    difficulty: 2,
    topics: ["JOIN", "GROUP BY", "HAVING"],
    estimatedMinutes: 30,
    schema: [
      {
        name: "containers",
        description: "Контейнеры терминала",
        columns: [
          { name: "id", type: "int" },
          { name: "code", type: "text" },
          { name: "status", type: "text" },
        ],
      },
      {
        name: "workers",
        description: "Докеры и охрана",
        columns: [
          { name: "id", type: "int" },
          { name: "full_name", type: "text" },
          { name: "role", type: "text" },
        ],
      },
      {
        name: "transfers",
        description: "Банковские переводы",
        columns: [
          { name: "id", type: "int" },
          { name: "worker_id", type: "int", references: "workers.id" },
          { name: "amount", type: "numeric" },
          { name: "sent_at", type: "timestamptz" },
        ],
      },
    ],
    stages: [1, 2, 3, 4, 5].map((id) => ({
      id,
      title: ["Контейнер", "Смена", "Деньги", "Сообщник", "Заказчик"][id - 1],
      question: "…",
      check: "value" as const,
      answer: "…",
      referenceSql: "…",
      hints: ["…"],
      evidence: { title: "…", description: "…" },
    })),
  },
];

export function getMockCase(slug: string): CaseManifest | undefined {
  return mockCases.find((c) => c.slug === slug);
}
