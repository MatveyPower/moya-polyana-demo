import type { Activity, Partner } from "./data";
export const stages = ["Презентация", "Фиксация", "Показ"] as const;
export type Stage = (typeof stages)[number];
export const levels = {
  Платиновый: ["💎", "#c1a5f4"],
  Золотой: ["🥇", "#ffd84c"],
  Серебряный: ["🥈", "#d8dbe5"],
  Бронзовый: ["🥉", "#edc193"],
  Спящий: ["😴", "#f4cccc"],
  Новичок: ["🌱", "#cceac6"],
  Остывший: ["🧊", "#c9dbf7"],
  Свободный: ["⚪", "#eeeeee"],
};
export type Level = keyof typeof levels;
export const limits = [2, 5, 10, 1, 2, 1, 2, 1, 60, 30];
export const signs: Record<string, string> = {
  Созвон: "📞",
  Переписка: "💬",
  Рассылка: "✉️",
  Встреча: "🤝",
  Презентация: "📊",
  Показ: "🏡",
  Фиксация: "📌",
  "Нет ответа": "📵",
};
export function sale(kind: Stage, p: number, date: string) {
  return {
    kind,
    p,
    date,
    state: kind === "Фиксация" ? "Новая" : "Проведено",
    result: "Думает",
    note: "",
  };
}
export type Sale = ReturnType<typeof sale>;
export function workspace() {
  return { sales: [] as Sale[] };
}
export function examples(day: (offset?: number) => string) {
  const w = workspace();
  function add(p: number, kind: Stage, d: number, result = "Думает") {
    const r = sale(kind, p, day(d));
    w.sales.push({
      ...r,
      state: kind === "Фиксация" ? "Прозвонена" : "Проведено",
      result,
    });
  }
  add(0, "Фиксация", -21);
  add(0, "Показ", -18, "Сделка");
  add(1, "Фиксация", -10);
  add(2, "Фиксация", -20);
  add(2, "Показ", -14);
  add(3, "Презентация", -5);
  add(5, "Фиксация", -65);
  for (let i = 0; i < 5; i++) {
    add(6, "Фиксация", -i - 4);
  }
  add(7, "Показ", -5);
  add(9, "Презентация", -12);
  return w;
}
export function shift(date: string, n: number) {
  return new Date(Date.parse(date) + 86400000 * n).toISOString().slice(0, 10);
}
export const counts = (rows: Sale[]) => [
  rows.filter((r) => r.kind === "Презентация" && r.state === "Проведено")
    .length,
  rows.filter((r) => r.kind === "Фиксация").length,
  rows.filter((r) => r.kind === "Показ" && r.state === "Проведено").length,
  rows.filter(
    (r) =>
      r.kind === "Показ" && r.state === "Проведено" && r.result === "Сделка",
  ).length,
];
export const effective = (r: Sale) =>
  r.kind === "Фиксация" || r.state === "Проведено";
export function stats(
  person: Partner,
  log: Activity[],
  rows: Sale[],
  today: string,
  thresholds = limits,
) {
  const contacts = log.filter(
    (e) =>
      e.p === person.id && e.date <= today && e.type !== "Задача выполнена",
  );
  const sales = rows.filter(
    (r) => r.p === person.id && r.date <= today && effective(r),
  );
  const [present, leads, shows, deals] = counts(sales);
  const [pd, pf, pp, gd, gs, ss, sf, bf, sleep, fresh] = thresholds;
  const tier: Level | null =
    deals >= pd || leads >= pf || present >= pp
      ? "Платиновый"
      : deals >= gd || shows >= gs
        ? "Золотой"
        : shows >= ss || leads >= sf
          ? "Серебряный"
          : leads >= bf
            ? "Бронзовый"
            : null;
  const latest = (dates: string[]) => dates.sort().at(-1) || "";
  const age = (date: string) =>
    date ? (Date.parse(today) - Date.parse(date)) / 86400000 : Infinity;
  const lastGoal = latest(
    sales.filter((s) => s.kind !== "Презентация").map((s) => s.date),
  );
  const calls = contacts.filter((c) => c.type === "Созвон");
  const meetings = contacts.filter((c) => c.type === "Встреча");
  const held = sales.filter((s) => s.kind !== "Фиксация");
  const meet = latest([...meetings, ...held].map((c) => c.date));
  const call = latest([meet, lastGoal, ...calls.map((c) => c.date)]);
  const any = latest([
    call,
    ...contacts.filter((c) => c.type !== "Нет ответа").map((c) => c.date),
  ]);
  const level: Level = tier
    ? lastGoal && age(lastGoal) > sleep
      ? "Спящий"
      : tier
    : !person.assigned && !any
      ? "Свободный"
      : age(any) <= fresh
        ? "Новичок"
        : "Остывший";
  const advice: string[] = [];
  function due(date: string, n: number, label: string) {
    if (age(date) > n)
      advice.push(label + (date ? " · " + age(date) + " дн." : " · не было"));
  }
  if (person.assigned) {
    due(any, 1, "✉️ Рассылка");
    due(call, 7, "📞 Созвон");
    due(meet, 30, "🤝 Встреча");
  }
  return {
    level,
    tier,
    advice,
    any,
    meet,
    call,
    lastGoal,
    values: [
      calls.length,
      meetings.length + held.length,
      present,
      leads,
      shows,
      deals,
    ],
    sales,
    contacts,
  };
}
export type Stats = ReturnType<typeof stats>;
