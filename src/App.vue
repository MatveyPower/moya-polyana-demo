<script setup>
import { ref, computed } from "vue";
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
  X,
  Search,
  Clock,
  CalendarPlus,
  ArrowLeft,
  Mail,
  PhoneMissed,
} from "lucide-vue-next";
import { seed, day } from "./data";
const key = "polyana-demo-v1",
  today = ref(day()),
  warn = ref("");
setInterval(() => (today.value = day()), 30000);
function load() {
  try {
    return JSON.parse(localStorage.getItem(key)) || seed();
  } catch {
    return seed();
  }
}
const db = ref(load()),
  page = ref(0),
  filter = ref(0),
  query = ref(""),
  id = ref(0),
  mobile = ref(false),
  dialog = ref(),
  mode = ref(""),
  form = ref({}),
  toast = ref("");
const symbols = { Созвон: "📞", Рассылка: "✉️", Встреча: "🤝" };
const tabs = ["Сегодня", "Партнёры", "Журнал"],
  types = {
    Созвон: Phone,
    Переписка: MessageCircle,
    Встреча: Handshake,
    "Нет ответа": PhoneMissed,
    Рассылка: Mail,
    "Задача выполнена": Check,
  };
let timeout;
function save(msg) {
  try {
    localStorage.setItem(key, JSON.stringify(db.value));
  } catch {
    warn.value = "Хранилище недоступно. Изменения пропадут после перезагрузки.";
  }
  clearTimeout(timeout);
  toast.value = msg;
  timeout = setTimeout(() => (toast.value = ""), 2500);
}
save("");
const person = (p) => db.value.people[p],
  who = computed(() => person(id.value));
const date = (v, options = { day: "numeric", month: "short" }) =>
  new Date(v + "T12:00").toLocaleDateString("ru", options).replace(/\.$/, "");
const byDate = (a, b) => a.date.localeCompare(b.date);
const history = computed(() => [...db.value.log].sort((a, b) => byDate(b, a)));
const personal = (p) =>
  history.value.find(
    (e) => e.p === p && ["Созвон", "Встреча", "Переписка"].includes(e.type),
  );
function gap(p) {
  const last = personal(p);
  if (!last) return "Личного контакта ещё не было";
  const n = (Date.parse(today.value) - Date.parse(last.date)) / 86400000;
  return "Личный контакт " + (n ? n + " дн. назад" : "сегодня");
}
const staleOnly = ref(false);
const stale = (p) =>
  !personal(p) ||
  Date.parse(today.value) - Date.parse(personal(p).date) >= 14 * 86400000;
const matches = (p) =>
  [person(p).name, person(p).agency]
    .join(" ")
    .toLowerCase()
    .includes(query.value.toLowerCase().trim());
const groups = computed(() => {
  const t = [...db.value.tasks].sort(byDate);
  return [
    t.filter((x) => !x.done && x.date < today.value),
    t.filter((x) => !x.done && x.date === today.value),
    t.filter((x) => !x.done && x.date > today.value),
    t.filter((x) => x.done).reverse(),
  ];
});
const lists = computed(() => [
  groups.value[0].concat(groups.value[1]),
  groups.value[2],
  groups.value[3],
]);
const entries = computed(() =>
  page.value === 0
    ? lists.value[filter.value]
    : page.value === 1
      ? db.value.people
          .map((a) => ({ p: a.id }))
          .filter((a) => matches(a.p) && (!staleOnly.value || stale(a.p)))
      : history.value.filter((a) => matches(a.p)),
);
const pending = computed(() =>
  db.value.tasks.filter((t) => t.p === id.value && !t.done).sort(byDate),
);
function nav(i, f = 0) {
  page.value = i;
  filter.value = f;
  staleOnly.value = false;
  mobile.value = false;
  query.value = "";
  if (entries.value.length) id.value = entries.value[0].p;
}
function select(p) {
  id.value = p;
  mobile.value = true;
  window.scrollTo(0, 0);
}
function toggle(t) {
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
  save(t.done ? "Задача выполнена" : "Задача возвращена");
}
function open(m, task) {
  mode.value = m;
  form.value = {
    p: id.value,
    type: "Созвон",
    note: "",
    title: task?.title || "",
    date: task?.date || today.value,
    task: task?.id,
    ids: [],
    name: "",
    agency: "",
    done: null,
  };
  dialog.value.showModal();
}
function submit() {
  const a = form.value,
    b = db.value,
    m = mode.value;
  if (m === "Сбросить демо") {
    db.value = seed();
    id.value = 0;
    nav(0);
  }
  if (m === "Новый партнёр") {
    id.value = b.people.length;
    b.people.push({
      id: id.value,
      name: a.name.trim(),
      agency: a.agency.trim() || "Частный брокер",
    });
    page.value = 1;
    staleOnly.value = false;
    query.value = "";
    select(id.value);
  }
  if (m === "Отметить рассылку" || m === "Записать контакт") {
    for (const p of m === "Отметить рассылку" ? a.ids : [a.p])
      b.log.unshift({
        p,
        date: today.value,
        type: m === "Отметить рассылку" ? "Рассылка" : a.type,
        note: a.note.trim(),
      });
    if (a.done !== null) toggle(b.tasks.find((t) => t.id === a.done));
  }
  if (a.title.trim()) {
    const task = { p: a.p, date: a.date, title: a.title.trim(), done: false };
    if (a.task != null)
      Object.assign(
        b.tasks.find((t) => t.id === a.task),
        task,
      );
    else b.tasks.push({ ...task, id: b.tasks.length });
    id.value = a.p;
  }
  dialog.value.close();
  save(
    m === "Отметить рассылку"
      ? "Отмечено получателей — " + a.ids.length
      : m === "Сбросить демо"
        ? "Демо восстановлено"
        : "Сохранено",
  );
}
const initials = (p) =>
  person(p)
    .name.split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0])
    .join("");
</script>
<template>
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
          <path d="M3 28 16 6l4 7M12 28 26 5l13 23M21 28l5-9 5 9" /></svg
        >Моя поляна
      </div>
      <nav>
        <button
          v-for="(label, i) in tabs"
          :class="{ active: page === i }"
          @click="nav(i)"
        >
          <component :is="[CalendarDays, Users, History][i]" />{{ label }}
        </button>
      </nav>
      <button
        class="reset"
        @click="open('Сбросить демо')"
        title="Сбросить демо"
      >
        <RotateCcw /> Демо
      </button>
    </div>
  </header>
  <main class="wrap" :class="{ mobile }">
    <p v-if="warn" role="alert">{{ warn }}</p>
    <div class="heading">
      <div>
        <div class="date">
          {{ date(today, { weekday: "long", day: "numeric", month: "long" }) }}
        </div>
        <h1>{{ ["План на день", "Партнёры", "Журнал контактов"][page] }}</h1>
      </div>
      <div class="actions">
        <button class="outline" @click="open('Отметить рассылку')">
          <Send />Рассылка</button
        ><button
          class="primary"
          @click="
            open(
              page === 1
                ? 'Новый партнёр'
                : page === 2
                  ? 'Записать контакт'
                  : 'Новая задача',
            )
          "
        >
          <Plus />{{ ["Задача", "Партнёр", "Контакт"][page] }}
        </button>
      </div>
    </div>
    <div class="columns">
      <section>
        <div class="filters" v-if="!page">
          <button
            v-for="(s, i) in ['На сегодня', 'Позже', 'Готово']"
            :class="{ on: filter === i }"
            @click="nav(0, i)"
          >
            {{ s }} <small>{{ lists[i].length }}</small>
          </button>
        </div>
        <label class="search" v-else
          ><Search /><input
            placeholder="Поиск по имени или агентству"
            v-model="query"
            type="search"
        /></label>
        <label class="stale" v-if="page === 1"
          ><input type="checkbox" v-model="staleOnly" />Без личного контакта от
          14 дней · {{ db.people.filter((p) => stale(p.id)).length }}</label
        >
        <div v-if="!entries.length" class="empty">
          {{
            page
              ? "Совпадений нет"
              : filter === 0
                ? "На сегодня всё готово"
                : "Здесь пока нет задач"
          }}
        </div>
        <template v-for="(e, i) in entries" :key="page + '-' + i">
          <h3
            v-if="
              !page &&
              !filter &&
              (i === 0 || (entries[i - 1].date !== today && e.date === today))
            "
            :class="{ late: e.date < today }"
          >
            <Clock v-if="e.date < today" /><CalendarDays v-else />{{
              e.date < today ? "Просрочено" : "Сегодня"
            }}
            · {{ groups[e.date < today ? 0 : 1].length }}
          </h3>
          <div class="row" :class="{ selected: e.p === id }">
            <button
              v-if="!page"
              class="check"
              :aria-label="e.done ? 'Вернуть задачу' : 'Выполнить задачу'"
              @click="toggle(e)"
            >
              <span><Check v-if="e.done" /></span>
            </button>
            <button class="entry" @click="select(e.p)">
              <span v-if="page === 1" class="avatar" :class="'c' + (e.p % 4)">{{
                initials(e.p)
              }}</span><component v-if="page === 2" :is="types[e.type]" />
              <div class="grow">
                <b>{{
                  !page
                    ? e.title
                    : page === 1
                      ? person(e.p).name
                      : person(e.p).name + " · " + e.type
                }}</b>
                <div class="muted">
                  {{
                    !page
                      ? person(e.p).name + " · " + person(e.p).agency
                      : page === 1
                        ? person(e.p).agency
                        : e.note
                  }}
                </div>
              </div>
              <small v-if="page === 1" :class="{ late: stale(e.p) }">{{
                gap(e.p)
              }}</small><small
                v-else-if="page || e.date !== today"
                :class="{ late: !page && !e.done && e.date < today }"
                >{{ date(e.date) }}</small
              >
              <ChevronRight />
            </button>
          </div>
        </template>
      </section>
      <aside>
        <button class="back" @click="mobile = false"><ArrowLeft />Назад</button>
        <div class="profile">
          <span class="avatar" :class="'c' + (id % 4)">{{ initials(id) }}</span>
          <div>
            <h2>{{ who.name }}</h2>
            <div class="muted">{{ who.agency }}</div>
          </div>
        </div>
        <div class="gap"><Clock />{{ gap(id) }}</div>
        <div class="actions">
          <button class="primary" @click="open('Записать контакт')">
            <Plus />Записать контакт</button
          ><button
            class="outline"
            @click="open('Новая задача')"
            aria-label="Добавить задачу"
            title="Добавить задачу"
          >
            <CalendarPlus />
          </button>
        </div>
        <h4>Договорённости</h4>
        <div class="muted" v-if="!pending.length">Нет открытых задач</div>
        <button
          class="promise"
          v-for="t in pending"
          @click="open('Изменить задачу', t)"
        >
          <div class="grow">
            {{ t.title }}
            <div :class="{ late: t.date < today }">
              {{ date(t.date) }} · изменить
            </div>
          </div>
          <ChevronRight />
        </button>
        <h4>История</h4>
        <div v-if="!history.some((e) => e.p === id)" class="muted">
          Контактов пока нет
        </div>
        <div class="event" v-for="e in history.filter((e) => e.p === id)">
          <span class="symbol" v-if="symbols[e.type]">{{
            symbols[e.type]
          }}</span
          ><component v-else :is="types[e.type]" />
          <div class="grow">
            <b>{{ e.type }}</b
            ><small>{{ date(e.date) }}</small>
            <div class="muted">{{ e.note }}</div>
          </div>
        </div>
      </aside>
    </div>
    <footer>Демо · Данные хранятся только в этом браузере</footer>
  </main>
  <dialog ref="dialog">
    <form @submit.prevent="submit">
      <div class="between">
        <h2>{{ mode }}</h2>
        <button type="button" aria-label="Закрыть" @click="dialog.close()">
          <X />
        </button>
      </div>
      <template v-if="mode === 'Сбросить демо'"
        ><p>
          Все ваши изменения в этом браузере будут удалены. Вернуть исходные
          примеры?
        </p></template
      >
      <template v-else-if="mode === 'Новый партнёр'"
        ><label
          >Имя и фамилия<input
            v-model="form.name"
            maxlength="70"
            required
            pattern=".*\S.*" /></label
        ><label
          >Агентство<input
            v-model="form.agency"
            maxlength="70"
            placeholder="Частный брокер" /></label
      ></template>
      <template v-else-if="mode === 'Отметить рассылку'"
        ><p>
          Отметьте тех, кому уже отправили материалы. Приложение само ничего не
          отправляет.
        </p>
        <label
          >Что отправили<input
            v-model="form.note"
            placeholder="Например, макеты для сторис"
            required
            pattern=".*\S.*"
            maxlength="180"
        /></label>
        <button
          type="button"
          class="link"
          @click="
            form.ids =
              form.ids.length === db.people.length
                ? []
                : db.people.map((p) => p.id)
          "
        >
          {{
            form.ids.length === db.people.length
              ? "Снять выбор"
              : "Выбрать всех"
          }}
        </button>
        <div class="recipients">
          <label v-for="p in db.people"
            ><input type="checkbox" v-model="form.ids" :value="p.id" />{{
              p.name
            }}
            · {{ p.agency }}</label
          >
        </div></template
      >
      <template v-else>
        <label
          >Партнёр<select
            v-model="form.p"
            @change="form.done = null"
            :disabled="form.task != null"
          >
            <option v-for="p in db.people" :value="p.id">
              {{ p.name }} · {{ p.agency }}
            </option>
          </select></label
        >
        <template v-if="mode === 'Записать контакт'">
          <label
            >Результат<select v-model="form.type">
              <option v-for="s in Object.keys(types).slice(0, 4)">
                {{ s }}
              </option>
            </select></label
          >
          <label
            >Заметка<textarea
              v-model="form.note"
              placeholder="О чём договорились?"
              maxlength="650"
            ></textarea>
          </label>
          <label v-if="db.tasks.some((t) => t.p === form.p && !t.done)"
            >Закрыть задачу<select v-model="form.done">
              <option :value="null">Оставить открытой</option>
              <option
                v-for="t in db.tasks.filter((t) => t.p === form.p && !t.done)"
                :value="t.id"
              >
                {{ t.title }}
              </option>
            </select></label
          >
        </template>
        <label
          >{{
            mode === "Записать контакт"
              ? "Следующий шаг · необязательно"
              : "Задача"
          }}<input
            v-model="form.title"
            :required="mode !== 'Записать контакт'"
            pattern=".*\S.*"
            placeholder="Например, отправить презентацию"
            maxlength="140"
        /></label>
        <label v-if="form.title || mode !== 'Записать контакт'"
          >Срок<input type="date" required v-model="form.date"
        /></label>
      </template>
      <button
        class="primary"
        :disabled="mode === 'Отметить рассылку' && !form.ids.length"
      >
        {{
          mode === "Отметить рассылку"
            ? "Отметить · " + form.ids.length
            : mode === "Сбросить демо"
              ? "Сбросить"
              : "Сохранить"
        }}
      </button>
    </form>
  </dialog>
  <div class="toast" role="status" v-if="toast">{{ toast }}</div>
</template>
