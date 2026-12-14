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
  await expect(app.locator(".row")).toHaveCount(1);
  await expect(app.locator(".row")).toContainText(
    "Отправить макеты для сторис",
  );
  await app.getByRole("button", { name: "Вернуть задачу" }).click();
  await app.getByRole("tab", { name: /На сегодня/ }).click();
  await expect(app.locator(".row")).toHaveCount(7);
});
test("Рассылка учитывается только у выбранных и не меняет дату разговора", async ({
  app,
}) => {
  await app.getByRole("button", { name: "Отметить рассылку" }).click();
  const form = app.getByRole("dialog");
  await form.getByLabel("Что отправили").fill("Прайс декабря");
  await expect(form.locator("button[type=submit]")).toBeDisabled();
  await form.getByRole("checkbox", { name: /Анна Белова/ }).check();
  await form.getByRole("checkbox", { name: /Олег Ветров/ }).check();
  await form.getByRole("button", { name: "Отметить · 2" }).click();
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
