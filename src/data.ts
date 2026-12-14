import { examples } from "./sales";
export function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function seed() {
  const rows: [string, string, string, number, number, string][] = [
    [
      "Анна Белова",
      "Северный берег",
      "Отправить макеты для сторис",
      -2,
      16,
      "Готова выложить сторис в пятницу. Нужны вертикальные макеты и цены на шале.",
    ],
    [
      "Олег Ветров",
      "Город и дом",
      "Уточнить дату презентации",
      -1,
      8,
      "Обсудили встречу на планёрке с брокерами.",
    ],
    [
      "Мария Орлова",
      "Точка роста",
      "Позвонить по условиям комиссии",
      0,
      12,
      "Ждёт уточнений по агентскому договору.",
    ],
    [
      "Денис Климов",
      "Линия Урала",
      "Подтвердить показ на выходных",
      0,
      3,
      "Покупатели хотят посмотреть два шале.",
    ],
    [
      "Вера Соколова",
      "Частный брокер",
      "Обсудить подборку для клиента",
      0,
      18,
      "Интересуют дома с видом на воду.",
    ],
    [
      "Иван Миронов",
      "Ключи",
      "Согласовать встречу в офисе",
      0,
      6,
      "Команда собирается по средам.",
    ],
    [
      "Алиса Полева",
      "Открытый город",
      "Отправить планировки",
      0,
      4,
      "Нужен вариант с двумя спальнями.",
    ],
    [
      "Павел Рощин",
      "Город и дом",
      "Узнать результат показа",
      2,
      5,
      "Клиент взял время на решение.",
    ],
    [
      "Лидия Романова",
      "Ключи",
      "Уточнить обратную связь",
      4,
      22,
      "Получила материалы для отдела продаж.",
    ],
    [
      "Кирилл Озеров",
      "Частный брокер",
      "Предложить встречу",
      6,
      10,
      "Готов обсудить сотрудничество.",
    ],
  ];
  const people: Partner[] = [],
    tasks: Task[] = [],
    log: Activity[] = [];
  rows.forEach(([name, agency, title, d, gap, note], id) => {
    people.push({ id, name, agency, assigned: id !== 8 });
    tasks.push({ id, p: id, title, date: day(d), done: false });
    if (id === 8) return;
    if (id === 4) gap = 42;
    log.push(
      {
        p: id,
        date: day(id === 4 ? -35 : -1 - (id % 2)),
        type: "Рассылка",
        note: "Новости со стройки и новые фото курорта",
      },
      { p: id, date: day(-gap), type: "Созвон", note },
      {
        p: id,
        date: day(-gap - 7),
        type: "Встреча",
        note: "Провели презентацию проекта в офисе.",
      },
    );
  });
  return { people, tasks, log, work: examples(day) };
}
export interface Partner {
  id: number;
  name: string;
  agency: string;
  assigned?: boolean;
}
export interface Task {
  id: number;
  p: number;
  title: string;
  date: string;
  done: boolean;
}
export const contactTypes = [
  "Созвон",
  "Переписка",
  "Встреча",
  "Нет ответа",
  "Рассылка",
] as const;
export type ContactType = (typeof contactTypes)[number];
export interface Activity {
  p: number;
  date: string;
  note: string;
  type: ContactType | "Задача выполнена";
  task?: number;
}
export type Database = ReturnType<typeof seed>;
