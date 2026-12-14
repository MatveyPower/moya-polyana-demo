import { defineComponent, ref, onUnmounted, computed } from "vue";
import {
  CalendarDays,
  Users,
  History,
  Plus,
  Send,
  Phone,
  MessageCircle,
  Handshake,
  Check,
  ChevronRight,
  RotateCcw,
  Search,
  Clock,
  CalendarPlus,
  ArrowLeft,
  Mail,
  PhoneMissed,
} from "lucide-vue-next";
import { day, type Task, type Activity, type Partner } from "./data";
import { usePlanner } from "./store";
import { useEditor } from "./editor";
const types = {
  Созвон: Phone,
  Переписка: MessageCircle,
  Встреча: Handshake,
  "Нет ответа": PhoneMissed,
  Рассылка: Mail,
  "Задача выполнена": Check,
};
const symbols: Partial<Record<Activity["type"], string>> = {
  Созвон: "📞",
  Рассылка: "✉️",
  Встреча: "🤝",
};
const tabs = ["Сегодня", "Партнёры", "Журнал"];
const date = (
  v: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
) =>
  new Date(v + "T12:00").toLocaleDateString("ru", options).replace(/\.$/, "");
function avatar(p: Partner) {
  return (
    <span class={["avatar", "c" + (p.id % 4)]}>
      {p.name
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0])
        .join("")}
    </span>
  );
}
export default defineComponent(() => {
  const store = usePlanner(),
    page = ref(0),
    filter = ref(0),
    query = ref(""),
    staleOnly = ref(false),
    id = ref(0),
    mobile = ref(false),
    toast = ref("");
  const clock = window.setInterval(() => (store.today = day()), 30000);
  let timeout: number;
  onUnmounted(() => {
    clearInterval(clock);
    clearTimeout(timeout);
  });
  function notify(msg: string) {
    clearTimeout(timeout);
    toast.value = msg;
    timeout = window.setTimeout(() => (toast.value = ""), 2500);
  }
  function gap(p: number) {
    const n = store.daysSince(p);
    return !Number.isFinite(n)
      ? "Личного контакта ещё не было"
      : "Личный контакт " + (n ? n + " дн. назад" : "сегодня");
  }
  const person = (p: number) => store.db.people[p];
  function matches(p: number) {
    return (person(p).name + " " + person(p).agency)
      .toLowerCase()
      .includes(query.value.toLowerCase().trim());
  }
  const entries = computed<(Task | Activity | { p: number })[]>(() =>
    page.value === 0
      ? store.lists[filter.value]
      : page.value === 1
        ? store.db.people
            .map((a) => ({ p: a.id }))
            .filter(
              (a) => matches(a.p) && (!staleOnly.value || store.stale(a.p)),
            )
        : store.history.filter((e) => matches(e.p)),
  );
  function nav(i: number, f = 0) {
    page.value = i;
    filter.value = f;
    mobile.value = false;
    query.value = "";
    staleOnly.value = false;
    id.value = entries.value[0]?.p ?? 0;
  }
  function select(p: number) {
    id.value = p;
    mobile.value = true;
    window.scrollTo(0, 0);
  }
  const editor = useEditor((msg, p, m) => {
    if (m === "Сбросить демо") nav(0);
    else if (m === "Новый партнёр") {
      nav(1);
      select(p);
    } else id.value = p;
    notify(msg);
  });
  const open = (mode: Parameters<typeof editor.open>[0], t?: Task) =>
    editor.open(mode, id.value, t);
  function row(e: Task | Activity | { p: number }, i: number) {
    const p = person(e.p),
      task = "title" in e ? e : null,
      event = "type" in e ? e : null,
      Icon = event ? types[event.type] : null;
    const late = task && !task.done && task.date < store.today;
    const overdue = store.lists[0].filter((t) => t.date < store.today).length;
    const heading = task && !filter.value && (i === 0 || i === overdue);
    return (
      <div key={page.value + "-" + i}>
        {heading && (
          <h3 class={{ late }}>
            {late ? <Clock /> : <CalendarDays />}
            {late ? "Просрочено" : "Сегодня"} ·{" "}
            {late ? overdue : store.lists[0].length - overdue}
          </h3>
        )}
        <div class={["row", { selected: e.p === id.value }]}>
          {task && (
            <button
              class="check"
              aria-label={task.done ? "Вернуть задачу" : "Выполнить задачу"}
              onClick={() => {
                store.toggle(task);
                notify(task.done ? "Задача выполнена" : "Задача возвращена");
              }}
            >
              <span>{task.done && <Check />}</span>
            </button>
          )}
          <button class="entry" onClick={() => select(p.id)}>
            {page.value === 1 && avatar(p)}
            {Icon && <Icon />}
            <div class="grow">
              <b>
                {task
                  ? task.title
                  : event
                    ? p.name + " · " + event.type
                    : p.name}
              </b>
              <div class="muted">
                {task
                  ? p.name + " · " + p.agency
                  : event
                    ? event.note
                    : p.agency}
              </div>
            </div>
            {"date" in e ? (
              (event || e.date !== store.today) && (
                <small class={{ late }}>{date(e.date)}</small>
              )
            ) : (
              <small class={{ late: store.stale(e.p) }}>{gap(e.p)}</small>
            )}
            <ChevronRight />
          </button>
        </div>
      </div>
    );
  }
  function profile() {
    const p = person(id.value),
      pending = store.pending(p.id),
      history = store.history.filter((e) => e.p === p.id);
    return (
      <aside>
        <button class="back" onClick={() => (mobile.value = false)}>
          <ArrowLeft />
          Назад
        </button>
        <div class="profile">
          {avatar(p)}
          <div>
            <h2>{p.name}</h2>
            <div class="muted">{p.agency}</div>
          </div>
        </div>
        <div class="gap">
          <Clock />
          {gap(p.id)}
        </div>
        <div class="actions">
          <button class="primary" onClick={() => open("Записать контакт")}>
            <Plus />
            Записать контакт
          </button>
          <button
            class="outline"
            aria-label="Добавить задачу"
            title="Добавить задачу"
            onClick={() => open("Новая задача")}
          >
            <CalendarPlus />
          </button>
        </div>
        <h4>Договорённости</h4>
        {!pending.length && <div class="muted">Нет открытых задач</div>}
        {pending.map((t) => (
          <button
            key={t.id}
            class="promise"
            onClick={() => open("Изменить задачу", t)}
          >
            <div class="grow">
              {t.title}
              <div class={{ late: t.date < store.today }}>
                {date(t.date)} · изменить
              </div>
            </div>
            <ChevronRight />
          </button>
        ))}
        <h4>История</h4>
        {!history.length && <div class="muted">Контактов пока нет</div>}
        {history.map((e, i) => {
          const Icon = types[e.type];
          return (
            <div class="event" key={i}>
              {symbols[e.type] ? (
                <span class="symbol">{symbols[e.type]}</span>
              ) : (
                <Icon />
              )}
              <div class="grow">
                <b>{e.type}</b>
                <small>{date(e.date)}</small>
                <div class="muted">{e.note}</div>
              </div>
            </div>
          );
        })}
      </aside>
    );
  }
  return () => (
    <>
      <header>
        <div class="wrap bar">
          <div class="brand">
            <svg
              width="37"
              height="34"
              viewBox="0 0 42 36"
              fill="none"
              stroke="#d0ed94"
              stroke-width="3"
              stroke-linecap="round"
            >
              <path d="M3 28 16 6l4 7M12 28 26 5l13 23M21 28l5-9 5 9" />
            </svg>
            Моя поляна
          </div>
          <nav>
            {tabs.map((label, i) => {
              const Icon = [CalendarDays, Users, History][i];
              return (
                <button
                  key={label}
                  class={{ active: page.value === i }}
                  onClick={() => nav(i)}
                >
                  <Icon />
                  {label}
                </button>
              );
            })}
          </nav>
          <button
            class="reset"
            onClick={() => open("Сбросить демо")}
            title="Сбросить демо"
          >
            <RotateCcw />
            Демо
          </button>
        </div>
      </header>
      <main class={["wrap", { mobile: mobile.value }]}>
        {store.warn && <p role="alert">{store.warn}</p>}
        <div class="heading">
          <div>
            <div class="date">
              {date(store.today, {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </div>
            <h1>
              {["План на день", "Партнёры", "Журнал контактов"][page.value]}
            </h1>
          </div>
          <div class="actions">
            <button class="outline" onClick={() => open("Отметить рассылку")}>
              <Send />
              Отметить рассылку
            </button>
            <button
              class="primary"
              onClick={() =>
                open(
                  page.value === 1
                    ? "Новый партнёр"
                    : page.value === 2
                      ? "Записать контакт"
                      : "Новая задача",
                )
              }
            >
              <Plus />
              {["Задача", "Партнёр", "Контакт"][page.value]}
            </button>
          </div>
        </div>
        <div class="columns">
          <section>
            {!page.value ? (
              <div class="filters">
                {["На сегодня", "Позже", "Готово"].map((s, i) => (
                  <button
                    key={s}
                    class={{ on: filter.value === i }}
                    onClick={() => nav(0, i)}
                  >
                    {s}
                    <small>{store.lists[i].length}</small>
                  </button>
                ))}
              </div>
            ) : (
              <label class="search">
                <Search />
                <input
                  placeholder="Поиск по имени или агентству"
                  v-model={query.value}
                  type="search"
                />
              </label>
            )}
            {page.value === 1 && (
              <label class="stale">
                <input type="checkbox" v-model={staleOnly.value} />
                Без личного контакта от 14 дней ·{" "}
                {store.db.people.filter((p) => store.stale(p.id)).length}
              </label>
            )}
            {!entries.value.length && (
              <div class="empty">
                {page.value
                  ? "Совпадений нет"
                  : filter.value === 0
                    ? "На сегодня всё готово"
                    : "Здесь пока нет задач"}
              </div>
            )}
            {entries.value.map(row)}
          </section>
          {profile()}
        </div>
        <footer>Демо · Данные хранятся только в этом браузере</footer>
      </main>
      {editor.renderEditor()}
      {toast.value && (
        <div class="toast" role="status">
          {toast.value}
        </div>
      )}
    </>
  );
});
