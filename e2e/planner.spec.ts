import { test, expect, nav, openAnna, contact, save } from "./fixture";
test("Разговор закрывает задачу и создаёт следующий шаг после перезагрузки", async ({
  app,
}) => {
  await openAnna(app);
  await contact(app);
  const form = app.getByRole("dialog");
  await form.getByLabel("Результат").selectOption({ label: "Встреча" });
  await form.getByLabel("Заметка").fill("Отдали макеты");
  await form
    .getByLabel("Закрыть задачу")
    .selectOption({ label: "Отправить макеты для сторис" });
  await form.getByLabel("Следующий шаг").fill("Уточнить публикацию");
  await form.getByLabel("Срок").fill("2026-12-16");
  await save(app);
  await expect(app.locator("aside")).toContainText("Личный контакт сегодня");
  await app.reload();
  await expect(app.locator("aside h2")).toBeVisible();
  await nav(app, "Задачи");
  await app.getByRole("tab", { name: /Позже/ }).click();
  await app
    .locator(".entry")
    .filter({ hasText: "Уточнить публикацию" })
    .click();
  await expect(
    app.locator("aside .event").filter({ hasText: "Отдали макеты" }),
  ).toContainText("Встреча");
  await nav(app, "Задачи");
  await app.getByRole("tab", { name: /Готово/ }).click();
  await expect(app.locator(".row")).toHaveCount(6);
  await app
    .locator(".row")
    .filter({ hasText: "Отправить макеты для сторис" })
    .getByRole("button", { name: "Вернуть задачу" })
    .click();
  await app.getByRole("tab", { name: /На сегодня/ }).click();
  await expect(app.locator(".row")).toHaveCount(7);
});
test("Рассылка учитывается только у выбранных и не меняет дату разговора", async ({
  app,
}) => {
  const action = app.getByRole("button", { name: /Разослать выбранным/ });
  await expect(app.getByText("Отметить рассылку")).toHaveCount(0);
  await nav(app, "Партнёры");
  await expect(action).toHaveCount(0);
  await app.getByLabel("Выбрать Анна Белова").check();
  await expect(action).toContainText("· 1");
  await app.locator(".search input").fill("Ветров");
  await app.getByLabel("Выбрать Олег Ветров").check();
  await expect(action).toContainText("· 2");
  await action.click();
  const form = app.getByRole("dialog");
  await expect(form.locator(".recipients>div")).toHaveCount(2);
  await expect(form).toContainText("Сообщения не отправятся");
  await app.keyboard.press("Escape");
  await expect(action).toContainText("· 2");
  await action.click();
  await form.getByLabel("Тема рассылки").fill("Прайс декабря");
  await form.getByRole("button", { name: "Записать в журнал · 2" }).click();
  await expect(action).toHaveCount(0);
  await app.reload();
  await nav(app, "Журнал");
  const rows = app.locator(".entry").filter({ hasText: "Прайс декабря" });
  await expect(rows).toHaveCount(2);
  await expect(rows.filter({ hasText: "Олег Ветров" })).toHaveCount(1);
  await rows.filter({ hasText: "Анна Белова" }).click();
  await expect(app.locator("aside .gap")).toContainText("16 дн. назад");
});
test("Нет ответа сохраняет партнёра в фильтре, диалог убирает", async ({
  app,
}) => {
  for (const type of ["Нет ответа", "Переписка"]) {
    await nav(app, "Партнёры");
    await app.locator(".search input").fill("северный");
    await app.locator(".stale input").check();
    await expect(app.locator(".row")).toHaveCount(1);
    await app.locator(".entry").click();
    await contact(app);
    await app.getByLabel("Результат").selectOption({ label: type });
    await save(app);
    await expect(app.locator("aside .event").first()).toContainText(type);
  }
  await nav(app, "Партнёры");
  await app.locator(".stale input").check();
  await expect(app.locator(".row")).toHaveCount(2);
  await expect(app.locator("section")).not.toContainText("Анна Белова");
});
test("Новый партнёр, задача, перенос срока и подтверждение сброса", async ({
  app,
}) => {
  await nav(app, "Партнёры");
  await app.locator(".heading .primary").click();
  const form = app.getByRole("dialog");
  await form.getByLabel("Имя и фамилия").fill("   ");
  await save(app);
  await expect(form).toBeVisible();
  await form.getByLabel("Имя и фамилия").fill("Тестовый Брокер");
  await save(app);
  await app.getByRole("button", { name: "Добавить задачу" }).click();
  await form.getByPlaceholder("Отправить макеты").fill("Обсудить договор");
  await save(app);
  await app.locator(".promise").click();
  await form.getByLabel("Срок").fill("2026-12-18");
  await save(app);
  await app.reload();
  await expect(app.locator("aside h2")).toBeVisible();
  await nav(app, "Задачи");
  await app.getByRole("tab", { name: /Позже/ }).click();
  const row = app.locator(".row").filter({ hasText: "Тестовый Брокер" });
  await expect(row).toContainText("Обсудить договор");
  await app.locator(".reset").click();
  await app.keyboard.press("Escape");
  await expect(row).toHaveCount(1);
  await app.locator(".reset").click();
  await form.getByRole("button", { name: "Сбросить" }).click();
  await app.reload();
  await nav(app, "Партнёры");
  await expect(app.locator(".row")).toHaveCount(10);
  await expect(app.locator("section")).not.toContainText("Тестовый Брокер");
});

test("Выбор по фильтру сохраняет скрытых, отмена не пишет в журнал", async ({
  app,
}) => {
  await nav(app, "Партнёры");
  const action = app.getByRole("button", { name: /Разослать выбранным/ });
  await app.getByLabel("Выбрать Олег Ветров").check();
  await app.locator(".stale input").check();
  await app.getByRole("button", { name: "Выбрать показанных · 3" }).click();
  await expect(action).toContainText("· 4");
  await app.getByRole("button", { name: "Снять с показанных · 3" }).click();
  await expect(action).toContainText("· 1");
  await app.getByRole("button", { name: "Снять весь выбор" }).click();
  await expect(action).toHaveCount(0);
  await app.locator(".stale input").uncheck();
  await app.getByRole("button", { name: "Выбрать показанных · 10" }).click();
  await expect(action).toContainText("· 10");
  await action.click();
  await app.getByLabel("Тема рассылки").fill("Не сохранять");
  await app.keyboard.press("Escape");
  await nav(app, "Журнал");
  await expect(app.locator("section")).not.toContainText("Не сохранять");
  await nav(app, "Партнёры");
  await expect(action).toHaveCount(0);
});
