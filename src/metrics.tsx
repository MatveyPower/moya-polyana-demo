import { ref, nextTick } from "vue";
import { ChevronLeft, ChevronRight, X, Pencil } from "lucide-vue-next";
import {
  effective as effectiveDraft,
  levels,
  shift,
  signs,
  stages,
  sale,
  type Stats,
  type Sale,
} from "./sales";
import { usePlanner } from "./store";
import { Button } from "./Button";
export function badge(s: Stats) {
  const [icon, color] = levels[s.level];
  return (
    <span class="rank" style={{ backgroundColor: color }}>
      {icon} {s.level}
      {s.level === "Спящий" && s.tier ? " · был " + levels[s.tier][0] : ""}
    </span>
  );
}
const labels = [
  "Созвоны",
  "Встречи",
  "Презентации",
  "Фиксации",
  "Показы",
  "Сделки",
];
const marks = ["📞", "🤝", "📊", "📌", "🏡", "💰"];
export function numbers(s: Stats, compact = false) {
  return (
    <span class={["numbers", { compact }]}>
      {s.values.map((n, i) => (
        <span key={i} title={labels[i]} aria-label={labels[i] + " " + n}>
          <strong>
            {marks[i]} {n}
          </strong>
          {!compact && <small>{labels[i]}</small>}
        </span>
      ))}
    </span>
  );
}
const short = (day: string) =>
  day ? day.slice(8) + "." + day.slice(5, 7) : "—";
export function useMetrics() {
  const store = usePlanner();
  const offset = ref(0);
  const edit = ref<HTMLDialogElement>(),
    draft = ref(sale("Фиксация", 0, store.today)),
    index = ref(-1);
  async function result(p: number, old?: Sale) {
    index.value = old ? store.db.work.sales.indexOf(old) : -1;
    draft.value = old ? { ...old } : sale("Фиксация", p, store.today);
    await nextTick();
    edit.value?.showModal();
  }
  function save(e: Event) {
    e.preventDefault();
    const r = { ...draft.value };
    if ((effectiveDraft(r) && r.date > store.today) || !r.date) return;
    if (index.value < 0) store.db.work.sales.push(r);
    else store.db.work.sales[index.value] = r;
    edit.value?.close();
  }
  function renderDialog() {
    const a = draft.value;
    const partner = store.db.people[a.p];
    if (!partner) return null;
    return (
      <dialog ref={edit}>
        <form onSubmit={save}>
          <div class="between">
            <h2>
              {index.value < 0 ? "Новый результат" : "Изменить результат"}
            </h2>
            <button
              type="button"
              aria-label="Закрыть"
              onClick={() => edit.value?.close()}
            >
              <X />
            </button>
          </div>
          <p>
            {partner.name} · {partner.agency}
          </p>
          <label>
            Событие
            <select
              value={a.kind}
              onChange={(e) => {
                const next = stages.find(
                  (k) => k === (e.target as HTMLSelectElement).value,
                );
                if (next)
                  draft.value = { ...sale(next, a.p, a.date), note: a.note };
              }}
            >
              {stages.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
          <label>
            Дата события
            <input
              type="date"
              required
              max={effectiveDraft(a) ? store.today : undefined}
              v-model={a.date}
            />
          </label>
          <label>
            Статус события
            <select key={a.kind} v-model={a.state}>
              {(a.kind === "Фиксация"
                ? ["Новая", "Прозвонена", "Отказ"]
                : ["Проведено", "Запланировано", "Перенесено", "Отменено"]
              ).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          {a.kind === "Показ" && a.state === "Проведено" && (
            <label>
              Итог показа
              <select v-model={a.result}>
                {["Думает", "Сделка", "Отказ"].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
          )}
          <label>
            Комментарий
            <input
              maxlength={200}
              v-model={a.note}
              placeholder="Без персональных данных"
            />
          </label>
          <Button class="primary" type="submit" variant="flat" color="primary">
            Сохранить
          </Button>
        </form>
      </dialog>
    );
  }
  function card(p: number) {
    const s = store.metrics[p],
      who = store.db.people[p];
    const rows = store.db.work.sales
      .filter((r) => r.p === p)
      .sort((a, b) => b.date.localeCompare(a.date));
    return (
      <div class="report">
        <div class="between">
          <h4>Результаты</h4>
          <button class="addResult" onClick={() => result(p)}>
            + Результат
          </button>
        </div>
        {numbers(s)}
        <div class="hints">
          <b>Что сделать</b>
          {who.assigned ? (
            s.advice.length ? (
              s.advice.map((t) => <div key={t}>{t}</div>)
            ) : (
              <div>✓ Всё в срок</div>
            )
          ) : (
            <button class="addResult" onClick={() => (who.assigned = true)}>
              Закрепить за собой
            </button>
          )}
        </div>
        <details>
          <summary>Как считается уровень</summary>
          <p>
            💎 2 сделки, 5 фиксаций или 10 презентаций. 🥇 1 сделка или 2
            показа. 🥈 1 показ или 2 фиксации. 🥉 1 фиксация.
          </p>
          <p>
            😴 Больше 60 дней с последней фиксации или показа у партнёра с
            уровнем. 🌱 Касание за 30 дней без уровня. 🧊 Дольше или касаний ещё
            нет. ⚪ Не закреплён и нет активности.
          </p>
          <p>
            Учитываем все фиксации. Проведённые презентации и показы также
            входят в число встреч. Сделка — итог показа.
          </p>
          <p>
            Подсказки появляются, когда прошло больше суток с касания, больше 7
            дней со звонка или больше 30 дней со встречи. Встреча и фиксация
            также сдвигают срок звонка. Рассылка не считается личным разговором.
          </p>
          <p>
            Касание {short(s.any)} · Встреча {short(s.meet)} · Фиксация или
            показ {short(s.lastGoal)}
          </p>
        </details>
        {!!rows.length && (
          <details>
            <summary>События · {rows.length}</summary>
            {rows.map((r, i) => (
              <button key={i} class="resultRow" onClick={() => result(p, r)}>
                <span>
                  {short(r.date)} · {r.kind} ·{" "}
                  {r.kind === "Показ" && r.state === "Проведено"
                    ? r.result
                    : r.state}
                  {r.note && <small>{r.note}</small>}
                </span>
                <Pencil />
              </button>
            ))}
          </details>
        )}
      </div>
    );
  }
  function calendar(
    ids: number[],
    select: (p: number) => void,
    record: (p: number, d: string) => void,
  ) {
    const end = shift(store.today, offset.value * 7);
    const dates = Array.from({ length: 7 }, (_, i) => shift(end, i - 6));
    return (
      <div class="calendar">
        <div class="between">
          <button aria-label="Назад на неделю" onClick={() => offset.value--}>
            <ChevronLeft />
          </button>
          <button onClick={() => (offset.value = 0)}>
            {short(dates[0])} — {short(end)} · {end.slice(0, 4)}
          </button>
          <button
            aria-label="Вперёд на неделю"
            disabled={!offset.value}
            onClick={() => offset.value++}
          >
            <ChevronRight />
          </button>
        </div>
        <p class="muted">
          Нажми на дату в строке партнёра, чтобы добавить касание.
        </p>
        <div class="week">
          <b>Партнёр</b>
          {dates.map((d) => (
            <span key={d}>
              {new Date(d + "T12:00").toLocaleDateString("ru", {
                weekday: "short",
              })}
              <br />
              {d.slice(-2)}
            </span>
          ))}
        </div>
        {ids.map((p) => {
          const s = store.metrics[p],
            person = store.db.people[p];
          return (
            <div
              key={p}
              class="week tierRow"
              style={{ "--tier": levels[s.level][1] }}
            >
              <button class="calName" onClick={() => select(p)}>
                {person.name}
                {badge(s)}
              </button>
              {dates.map((d) => {
                const events = [
                  ...s.contacts.filter((e) => e.date === d).map((e) => e.type),
                  ...s.sales.filter((e) => e.date === d).map((e) => e.kind),
                ];
                const label =
                  person.name + " " + short(d) + " " + events.join(", ");
                return (
                  <button
                    key={d}
                    title={label}
                    aria-label={label}
                    class={{ touched: events.length > 0 }}
                    onClick={() => record(p, d)}
                  >
                    {events.map((t) => signs[t]).join("") || "+"}
                  </button>
                );
              })}
            </div>
          );
        })}
        <p class="muted">
          ✉️ Рассылка · 📞 Созвон · 🤝 Встреча · 💬 Переписка · 📵 Нет ответа ·
          📊 Презентация · 📌 Фиксация · 🏡 Показ
        </p>
      </div>
    );
  }
  return { calendar, card, renderDialog, offset };
}
