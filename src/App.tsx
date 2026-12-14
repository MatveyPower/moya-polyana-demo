import { useRoutes } from "./routes";
import { badge, numbers, useMetrics } from "./metrics";
import { levels } from "./sales";
import { defineComponent, ref, onUnmounted, computed, watch } from "vue";
import {
  CalendarDays,
  Users,
  History,
  Plus,
  Send,
  X,
  Phone,
  MessageCircle,
  Handshake,
  Check,
  ChevronRight,
  RotateCcw,
  Pencil,
  Clock,
  CalendarPlus,
  ArrowLeft,
  Mail,
  PhoneMissed,
} from "lucide-vue-next";
import { Button as VBtn } from "./Button";
import { VAvatar, VTextField, VTab, VTabs } from "vuetify/components";
import { type Task, type Activity, type Partner } from "./data";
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
const tabs = ["Задачи", "Партнёры", "Журнал"];
const date = (
  v: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
) =>
  new Date(v + "T12:00").toLocaleDateString("ru", options).replace(/\.$/, "");
function avatar(p: Partner) {
  return (
    <VAvatar class="avatar" color="primary" variant="tonal" size="48">
      {p.name
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0])
        .join("")}
    </VAvatar>
  );
}
export default defineComponent(() => {
  const columns = ref<HTMLDivElement>();
  const store = usePlanner(),
    page = ref(0),
    filter = ref(0),
    query = ref(""),
    staleOnly = ref(false),
    id = ref(0),
    mobile = ref(false),
    toast = ref("");

  const report = useMetrics(),
    level = ref(""),
    calendar = ref(false);
  const recipients = ref<number[]>([]);
  let timeout: number;
  onUnmounted(() => {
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
              (a) =>
                matches(a.p) &&
                (!level.value || store.metrics[a.p].level === level.value) &&
                (!staleOnly.value || store.stale(a.p)),
            )
        : store.history.filter((e) => matches(e.p)),
  );
  const visibleIds = computed(() =>
    page.value === 1 ? entries.value.map((e) => e.p) : [],
  );
  const allVisible = computed(
    () =>
      visibleIds.value.length > 0 &&
      visibleIds.value.every((p) => recipients.value.includes(p)),
  );
  function toggleVisible() {
    const ids = new Set(recipients.value);
    const remove = allVisible.value;
    for (const p of visibleIds.value)
      if (remove) ids.delete(p);
      else ids.add(p);
    recipients.value = [...ids];
  }
  watch(entries, (rows) => {
    if (!mobile.value && rows.length && !rows.some((e) => e.p === id.value))
      id.value = rows[0].p;
  });
  useRoutes(
    {
      page,
      filter,
      query,
      staleOnly,
      id,
      mobile,
      level,
      calendar,
      offset: report.offset,
    },
    (p) => !!store.db.people[p],
    () => {
      recipients.value = [];
      document
        .querySelectorAll<HTMLDialogElement>("dialog[open]")
        .forEach((d) => d.close());
      columns.value?.scrollTo(0, 0);
      window.scrollTo(0, 0);
    },
  );
  function nav(i: number, f = 0) {
    columns.value?.scrollTo(0, 0);
    if (i !== page.value) recipients.value = [];
    page.value = i;
    filter.value = f;
    mobile.value = false;
    query.value = "";
    staleOnly.value = false;
    level.value = "";
    calendar.value = false;
    report.offset.value = 0;
    id.value = entries.value[0]?.p ?? 0;
  }
  function select(p: number) {
    id.value = p;
    mobile.value = true;
    columns.value?.scrollTo(0, 0);
    window.scrollTo(0, 0);
  }
  const editor = useEditor((msg, p, m) => {
    if (m === "Рассылка") recipients.value = [];
    if (m === "Сбросить демо") nav(0);
    else if (m === "Новый партнёр") {
      nav(1);
      select(p);
    } else id.value = p;
    notify(msg);
  });
  const open = (mode: Parameters<typeof editor.open>[0], t?: Task) =>
    editor.open(mode, id.value, t);
  const overdueCount = computed(
    () => store.lists[0].filter((t) => t.date < store.today).length,
  );
  function elapsed(p: number) {
    const n = store.daysSince(p);
    return !Number.isFinite(n)
      ? "Не было"
      : n === 0
        ? "Сегодня"
        : n === 1
          ? "Вчера"
          : n + " дн. назад";
  }
  function row(e: Task | Activity | { p: number }, i: number) {
    const p = person(e.p),
      task = "title" in e ? e : null,
      event = "type" in e ? e : null,
      Icon = event ? types[event.type] : null;
    const late = task && !task.done && task.date < store.today;
    const overdue = overdueCount.value;
    const heading = task && !filter.value && (i === 0 || i === overdue);
    return (
      <div key={page.value + "-" + (page.value === 1 ? p.id : i)}>
        {heading && (
          <h3 class={{ late }}>
            <span>
              {late ? "Просрочено" : "Сегодня"} ·{" "}
              {late ? overdue : store.lists[0].length - overdue}
            </span>
            <span>Партнёр</span>
            <span>Личный контакт</span>
          </h3>
        )}
        <div
          class={[
            "row",
            {
              selected: page.value !== 1 && e.p === id.value,
              tierRow: page.value === 1,
              picked: page.value === 1 && recipients.value.includes(p.id),
            },
          ]}
          style={
            page.value === 1
              ? { "--tier": levels[store.metrics[p.id].level][1] }
              : undefined
          }
        >
          {page.value === 1 && (
            <label class="pick">
              <input
                type="checkbox"
                aria-label={"Выбрать " + p.name}
                value={p.id}
                v-model={recipients.value}
              />
            </label>
          )}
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
          <button
            class={["entry", { task: !!task }]}
            onClick={() => select(p.id)}
          >
            {Icon && <Icon />}
            {task ? (
              <>
                <div class="taskText">
                  <b>{task.title}</b>
                  {(task.date !== store.today || task.done) && (
                    <small class={{ late }}>{date(task.date)}</small>
                  )}
                </div>
                <div class="identity">
                  {p.name}
                  <div class="muted">{p.agency}</div>
                </div>
                <small class="elapsed">{elapsed(p.id)}</small>
              </>
            ) : !event ? (
              <div class="partnerLine">
                <div class="between">
                  <b>{p.name}</b>
                  {badge(store.metrics[p.id])}
                </div>
                <div class="muted">
                  {p.agency} · {gap(e.p)}
                </div>
                {numbers(store.metrics[p.id], true)}
              </div>
            ) : (
              <>
                <div class="grow">
                  <b>{p.name + " · " + event.type}</b>
                  <div class="muted">{event.note}</div>
                </div>
                <small>{date(event.date)}</small>
              </>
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
            {badge(store.metrics[p.id])}
            <div class="muted">{p.agency}</div>
          </div>
        </div>
        <div class="gap">
          <Clock />
          {gap(p.id)}
        </div>
        <div class="actions">
          <VBtn
            variant="flat"
            color="primary"
            class="primary"
            onClick={() => open("Записать контакт")}
          >
            <Plus />
            Записать контакт
          </VBtn>
          <VBtn
            variant="outlined"
            color="primary"
            class="outline"
            aria-label="Добавить задачу"
            title="Добавить задачу"
            onClick={() => open("Новая задача")}
          >
            <CalendarPlus />
          </VBtn>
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
              <div class={{ late: t.date < store.today }}>{date(t.date)}</div>
            </div>
            <Pencil />
          </button>
        ))}
        {report.card(p.id)}
        <h4>История контактов</h4>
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
              stroke="#24663d"
              stroke-width="3"
              stroke-linecap="round"
            >
              <path d="M3 28 16 6l4 7M12 28 26 5l13 23M21 28l5-9 5 9" />
            </svg>
            Моя поляна
          </div>
          <button
            class="reset"
            onClick={() => open("Сбросить демо")}
            title="Сбросить демо"
          >
            <RotateCcw />
            Сбросить демо
          </button>
        </div>
      </header>
      <main class={["wrap", { mobile: mobile.value }]}>
        {store.warn && <p role="alert">{store.warn}</p>}
        <nav>
          {tabs.map((label, i) => {
            const Icon = [CalendarDays, Users, History][i];
            return (
              <VBtn
                key={label}
                class={{ active: page.value === i }}
                onClick={() => nav(i)}
              >
                <span>
                  <Icon />
                </span>
                {label}
              </VBtn>
            );
          })}
        </nav>
        <div ref={columns} class="columns">
          <section>
            <div class="heading">
              <div>
                <h1>
                  {["Задачи", "Партнёры", "Журнал контактов"][page.value]}
                </h1>
                <div class="date">
                  {date(store.today, {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                </div>
              </div>
              <div class="actions">
                <VBtn
                  class="primary"
                  color="primary"
                  variant="flat"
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
                </VBtn>
              </div>
            </div>
            {!page.value ? (
              <VTabs
                class="filters"
                color="primary"
                modelValue={filter.value}
                onUpdate:modelValue={(v) => nav(0, Number(v))}
              >
                {["На сегодня", "Позже", "Готово"].map((s, i) => (
                  <VTab key={s} value={i}>
                    {s} <small>{store.lists[i].length}</small>
                  </VTab>
                ))}
              </VTabs>
            ) : (
              <VTextField
                class="search"
                label="Поиск по имени или агентству"
                modelValue={query.value}
                onUpdate:modelValue={(v) => (query.value = v ?? "")}
                type="search"
              />
            )}
            {page.value === 1 && (
              <>
                <div class="modeLine">
                  <select aria-label="Уровень партнёра" v-model={level.value}>
                    <option value="">Все уровни</option>
                    {Object.entries(levels).map(([label, [mark]]) => (
                      <option key={label} value={label}>
                        {mark} {label}
                      </option>
                    ))}
                  </select>
                  <button
                    aria-pressed={calendar.value}
                    onClick={() => {
                      calendar.value = !calendar.value;
                      recipients.value = [];
                    }}
                  >
                    <CalendarDays />
                    {calendar.value ? "К списку" : "Календарь"}
                  </button>
                </div>
                <div class="partnerTools">
                  <label class="stale">
                    <input type="checkbox" v-model={staleOnly.value} />
                    Без личного контакта от 14 дней ·{" "}
                    {store.db.people.filter((p) => store.stale(p.id)).length}
                  </label>
                  {!calendar.value && (
                    <button
                      class="visibleToggle"
                      disabled={!visibleIds.value.length}
                      onClick={toggleVisible}
                    >
                      {allVisible.value
                        ? "Снять с показанных"
                        : "Выбрать показанных"}{" "}
                      · {visibleIds.value.length}
                    </button>
                  )}
                </div>
              </>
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
            {page.value === 1 && calendar.value
              ? report.calendar(visibleIds.value, select, (p, d) =>
                  editor.open("Записать контакт", p, undefined, [], d),
                )
              : entries.value.map(row)}
            {page.value === 1 && recipients.value.length > 0 && (
              <div class="bulk">
                <button
                  class="clearPick"
                  aria-label="Снять весь выбор"
                  title="Снять весь выбор"
                  onClick={() => (recipients.value = [])}
                >
                  <X />
                </button>
                <VBtn
                  color="primary"
                  variant="flat"
                  onClick={() =>
                    editor.open(
                      "Рассылка",
                      id.value,
                      undefined,
                      recipients.value,
                    )
                  }
                >
                  <Send />
                  <span aria-live="polite">
                    Разослать выбранным · {recipients.value.length}
                  </span>
                </VBtn>
              </div>
            )}
            <footer>Демо · Данные хранятся только в этом браузере</footer>
          </section>
          {profile()}
        </div>
      </main>
      {editor.renderEditor()}
      {report.renderDialog()}
      {toast.value && (
        <div class="toast" role="status">
          {toast.value}
        </div>
      )}
    </>
  );
});
