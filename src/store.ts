import { workspace, stats } from "./sales";
import { useLocalStorage, useIntervalFn } from "@vueuse/core";
import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { day, seed, type Task, type Database, type ContactType } from "./data";
const key = "polyana-demo-v1";
// The old team link used its own key. Only adopt that data if there is no primary profile.
function initialData(): Database {
  try {
    if (localStorage.getItem(key) === null) {
      const legacy = localStorage.getItem("polyana-team-v1");
      if (legacy) {
        const data = JSON.parse(legacy);
        if (
          Array.isArray(data?.people) &&
          data.people.length &&
          Array.isArray(data.tasks) &&
          Array.isArray(data.log)
        )
          return data;
      }
    }
  } catch {
    /* The storage hook reports unavailable persistence. */
  }
  return seed();
}
export const usePlanner = defineStore("planner", () => {
  const today = ref(day()),
    warn = ref("");
  useIntervalFn(() => {
    today.value = day();
  }, 30000);
  const db = useLocalStorage<Database>(key, initialData(), {
    onError() {
      warn.value =
        "Хранилище недоступно. Проверьте сохранение изменений перед выходом.";
    },
  });
  // Legacy v1 profiles keep their original history without invented sales.
  if (!db.value.work) {
    db.value.work = workspace();
    for (const person of db.value.people) person.assigned ??= true;
  }
  const metrics = computed(() =>
    db.value.people.map((person) =>
      stats(person, db.value.log, db.value.work.sales, today.value),
    ),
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
    for (const [p, s] of metrics.value.entries())
      if (s.meet > (dates.get(p) || "")) dates.set(p, s.meet);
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
  function addPartner(name: string, agency: string, assigned = true) {
    const id = db.value.people.length;
    db.value.people.push({
      id,
      assigned,
      name: name.trim(),
      agency: agency.trim() || "Частный брокер",
    });
    return id;
  }
  function record(
    ids: number[],
    type: ContactType,
    note: string,
    done: number | null = null,
    date = today.value,
  ) {
    for (const p of ids)
      db.value.log.unshift({ p, date, type, note: note.trim() });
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
    metrics,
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
