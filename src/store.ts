import { defineStore } from "pinia";
import { ref, computed, watch } from "vue";
import { day, seed, type Task, type Database, type ContactType } from "./data";
const key = "polyana-demo-v1";
function load(): Database {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : seed();
}
export const usePlanner = defineStore("planner", () => {
  const today = ref(day()),
    warn = ref(""),
    db = ref(seed());
  try {
    db.value = load();
  } catch {
    warn.value =
      "Не удалось прочитать данные. Изменения действуют только до перезагрузки.";
  }
  if (!warn.value)
    watch(
      db,
      (value) => {
        try {
          localStorage.setItem(key, JSON.stringify(value));
          warn.value = "";
        } catch {
          warn.value = "Не удалось сохранить изменения в браузере.";
        }
      },
      { deep: true, immediate: true },
    );
  const history = computed(() =>
    [...db.value.log].sort((a, b) => b.date.localeCompare(a.date)),
  );
  const last = computed(() => {
    const dates = new Map<number, string>();
    for (const e of history.value)
      if (
        !dates.has(e.p) &&
        ["Созвон", "Встреча", "Переписка"].includes(e.type)
      )
        dates.set(e.p, e.date);
    return dates;
  });
  function daysSince(p: number) {
    const d = last.value.get(p);
    return d ? (Date.parse(today.value) - Date.parse(d)) / 86400000 : Infinity;
  }
  const stale = (p: number) => daysSince(p) >= 14;
  const tasks = computed(() =>
    [...db.value.tasks].sort((a, b) => a.date.localeCompare(b.date)),
  );
  const pending = (p: number) =>
    tasks.value.filter((t) => t.p === p && !t.done);
  const lists = computed(() => [
    tasks.value.filter((t) => !t.done && t.date <= today.value),
    tasks.value.filter((t) => !t.done && t.date > today.value),
    tasks.value.filter((t) => t.done).reverse(),
  ]);
  function toggle(t: Task) {
    t.done = !t.done;
    if (t.done)
      db.value.log.unshift({
        p: t.p,
        type: "Задача выполнена",
        note: t.title,
        date: today.value,
        task: t.id,
      });
    else db.value.log = db.value.log.filter((e) => e.task !== t.id);
  }
  function addPartner(name: string, agency: string) {
    const id = db.value.people.length;
    db.value.people.push({
      id,
      name: name.trim(),
      agency: agency.trim() || "Частный брокер",
    });
    return id;
  }
  function record(
    ids: number[],
    type: ContactType | "Рассылка",
    note: string,
    done: number | null = null,
  ) {
    for (const p of ids)
      db.value.log.unshift({ p, date: today.value, type, note: note.trim() });
    const task = db.value.tasks.find(
      (t) => t.id === done && !t.done && ids.includes(t.p),
    );
    if (task) toggle(task);
  }
  function saveTask(p: number, title: string, date: string, id?: number) {
    const t = { p, title: title.trim(), date, done: false };
    if (id === undefined)
      db.value.tasks.push({ ...t, id: db.value.tasks.length });
    else Object.assign(db.value.tasks[id], t);
  }
  function reset() {
    db.value = seed();
  }
  return {
    today,
    db,
    warn,
    history,
    daysSince,
    stale,
    pending,
    lists,
    toggle,
    addPartner,
    record,
    saveTask,
    reset,
  };
});
