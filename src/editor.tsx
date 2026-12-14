import { Button as VBtn } from "./Button";
import { ref, nextTick } from "vue";
import { X } from "lucide-vue-next";
import { contactTypes, type ContactType, type Task } from "./data";
import { usePlanner } from "./store";
type Mode =
  | "Новая задача"
  | "Изменить задачу"
  | "Новый партнёр"
  | "Записать контакт"
  | "Рассылка"
  | "Сбросить демо";
export function useEditor(
  saved: (message: string, p: number, mode: Mode) => void,
) {
  const store = usePlanner(),
    dialog = ref<HTMLDialogElement>(),
    mode = ref<Mode>("Новая задача");
  function draft(p: number, task?: Task) {
    return {
      p,
      task: task?.id,
      title: task?.title || "",
      date: task?.date || store.today,
      name: "",
      agency: "",
      note: "",
      assigned: true,
      occurred: store.today,
      ids: [] as number[],
      type: "Созвон" as ContactType,
      done: null as number | null,
    };
  }
  const form = ref(draft(0));
  async function open(
    m: Mode,
    p: number,
    task?: Task,
    ids: number[] = [],
    occurred = store.today,
  ) {
    mode.value = m;
    form.value = { ...draft(p, task), occurred, ids: [...ids] };
    await nextTick();
    dialog.value?.showModal();
  }
  function submit(event: Event) {
    event.preventDefault();
    const a = form.value,
      m = mode.value;
    let message = "Сохранено";
    if (m === "Сбросить демо") {
      store.reset();
      message = "Демо восстановлено";
    }
    if (m === "Новый партнёр")
      a.p = store.addPartner(a.name, a.agency, a.assigned);
    if (m === "Рассылка") {
      store.record(a.ids, "Рассылка", a.note);
      message = "Демо · записей в журнале — " + a.ids.length;
    }
    if (m === "Записать контакт")
      store.record([a.p], a.type, a.note, a.done, a.occurred);
    if (a.title.trim()) store.saveTask(a.p, a.title, a.date, a.task);
    dialog.value?.close();
    saved(message, a.p, m);
  }
  function renderEditor() {
    const a = form.value,
      m = mode.value,
      people = store.db.people,
      contact = m === "Записать контакт",
      pending = store.pending(a.p);
    const pattern = ".*\\S.*";
    return (
      <dialog ref={dialog}>
        <form key={m} onSubmit={submit}>
          <div class="between">
            <h2>{m}</h2>
            <button
              type="button"
              aria-label="Закрыть"
              onClick={() => dialog.value?.close()}
            >
              <X />
            </button>
          </div>
          {m === "Сбросить демо" ? (
            <p>
              Все ваши изменения в этом браузере будут удалены. Вернуть исходные
              примеры?
            </p>
          ) : m === "Новый партнёр" ? (
            <>
              <label>
                Имя и фамилия
                <input
                  v-model={a.name}
                  maxlength={70}
                  required
                  pattern={pattern}
                />
              </label>
              <label>
                Агентство
                <input
                  v-model={a.agency}
                  maxlength={70}
                  placeholder="Частный брокер"
                />
              </label>
              <label class="assign">
                <input type="checkbox" v-model={a.assigned} />
                Закрепить за собой
              </label>
            </>
          ) : m === "Рассылка" ? (
            <>
              <p>
                Это демо. В журнале появится запись для каждого выбранного
                партнёра. Сообщения не отправятся.
              </p>
              <label>
                Тема рассылки
                <input
                  v-model={a.note}
                  placeholder="Макеты для сторис"
                  required
                  pattern={pattern}
                  maxlength={180}
                />
              </label>
              <div class="recipients">
                {people
                  .filter((p) => a.ids.includes(p.id))
                  .map((p) => (
                    <div key={p.id}>
                      {p.name} · {p.agency}
                    </div>
                  ))}
              </div>
            </>
          ) : (
            <>
              <label>
                Партнёр
                <select
                  v-model={a.p}
                  disabled={a.task != null}
                  onChange={() => (a.done = null)}
                >
                  {people.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              {contact && (
                <>
                  <label>
                    Результат
                    <select v-model={a.type}>
                      {contactTypes.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Дата контакта
                    <input
                      type="date"
                      required
                      max={store.today}
                      v-model={a.occurred}
                    />
                  </label>
                  <label>
                    Заметка
                    <textarea
                      v-model={a.note}
                      placeholder="О чём договорились?"
                      maxlength={650}
                    />
                  </label>
                  {!!pending.length && (
                    <label>
                      Закрыть задачу
                      <select v-model={a.done}>
                        <option value={null}>Оставить открытой</option>
                        {pending.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.title}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </>
              )}
              <label>
                {contact ? "Следующий шаг · необязательно" : "Задача"}
                <input
                  v-model={a.title}
                  required={!contact}
                  pattern={pattern}
                  placeholder="Отправить макеты"
                  maxlength={140}
                />
              </label>
              {(a.title || !contact) && (
                <label>
                  Срок
                  <input type="date" required v-model={a.date} />
                </label>
              )}
            </>
          )}
          <VBtn
            type="submit"
            variant="flat"
            color="primary"
            class="primary"
            disabled={m === "Рассылка" && !a.ids.length}
          >
            {m === "Рассылка"
              ? "Записать в журнал · " + a.ids.length
              : m === "Сбросить демо"
                ? "Сбросить"
                : "Сохранить"}
          </VBtn>
        </form>
      </dialog>
    );
  }
  return { open, renderEditor };
}
