import type { PublicCase } from "@lastcase/shared";

// TODO: заменить на данные из мета-БД, когда будет API
export const mockCases: PublicCase[] = [
  {
    slug: "hotel-night",
    caseNumber: "0427",
    title: "Ночь в отеле «Мерсер»",
    brief:
      "15 марта, 23:40. В номере 1208 найден управляющий отеля. Камеры на этаже отключены с 22:00 до 23:30. У тебя есть журнал ключ-карт, звонки и список гостей. Начни со свидетеля.",
    difficulty: 1,
    topics: ["SELECT", "WHERE", "ORDER BY"],
    estimatedMinutes: 15,
    stages: [
      { id: 1, title: "Свидетель", question: "Кто вызвал охрану?", check: "value", hintCount: 3 },
      { id: 2, title: "Показания", question: "Что свидетель видел в коридоре?", check: "value", hintCount: 2 },
      { id: 3, title: "Ключ-карта", question: "Чья карта открыла 1208 после 22:00?", check: "value", hintCount: 3 },
      { id: 4, title: "Убийца", question: "Кто убийца?", check: "value", hintCount: 3 },
    ],
  },
  {
    slug: "pier-17",
    caseNumber: "0512",
    title: "Пирс 17",
    brief:
      "Из контейнерного терминала пропал груз на $2 млн. Документы в порядке, охрана ничего не видела. Банковские переводы говорят больше, чем люди.",
    difficulty: 2,
    topics: ["JOIN", "GROUP BY", "HAVING"],
    estimatedMinutes: 30,
    stages: [
      { id: 1, title: "Контейнер", question: "Какой контейнер вскрыли?", check: "value", hintCount: 2 },
      { id: 2, title: "Смена", question: "Кто работал в ту смену?", check: "resultset", hintCount: 3 },
      { id: 3, title: "Деньги", question: "У кого были подозрительные переводы?", check: "value", hintCount: 3 },
      { id: 4, title: "Сообщник", question: "Кто сообщник в порту?", check: "value", hintCount: 2 },
      { id: 5, title: "Заказчик", question: "Кто заказал ограбление?", check: "value", hintCount: 3 },
    ],
  },
];

export function getMockCase(slug: string): PublicCase | undefined {
  return mockCases.find((c) => c.slug === slug);
}
