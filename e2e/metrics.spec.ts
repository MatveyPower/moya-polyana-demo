import { test, expect, nav, openAnna, save } from "./fixture";
test("Восемь уровней, фильтр и подсказки", async ({ app }) => {
  await nav(app, "Партнёры");
  const level = app.getByLabel("Уровень партнёра");
  for (const [name, count] of Object.entries({
    Золотой: 1,
    Серебряный: 2,
    Бронзовый: 1,
    Платиновый: 1,
    Новичок: 2,
    Спящий: 1,
    Остывший: 1,
    Свободный: 1,
  })) {
    await level.selectOption(name);
    await expect(app.locator(".row")).toHaveCount(count);
    await expect(app.locator(".row .rank").first()).toContainText(name);
  }
  await level.selectOption("Спящий");
  await app.locator(".entry").click();
  await expect(app.locator("aside .rank")).toContainText("был 🥉");
  await expect(app.locator(".hints")).toContainText("Рассылка");
});
test("Фиксация, показ, сделка и отмена пересчитывают показатели", async ({
  app,
}) => {
  await openAnna(app);
  const form = app.getByRole("dialog"),
    rank = app.locator("aside .rank");
  await expect(rank).toContainText("Золотой");
  await app.getByText("+ Результат").click();
  await form
    .getByRole("combobox", { name: "Событие", exact: true })
    .selectOption("Показ");
  await form.getByLabel("Итог показа").selectOption("Сделка");
  await form.getByLabel("Комментарий").fill("Контрольный показ");
  await save(app);
  await expect(rank).toContainText("Платиновый");
  await expect(app.locator('aside [aria-label="Сделки 2"]')).toBeVisible();
  await expect(app.locator(".hints")).toContainText("Всё в срок");
  await app.locator("summary").filter({ hasText: "События" }).click();
  await app.getByText("Контрольный показ").click();
  await form.getByLabel("Статус события").selectOption("Отменено");
  await save(app);
  await expect(rank).toContainText("Золотой");
  await app.reload();
  await expect(app.locator("aside h2")).toHaveText("Анна Белова");
  await expect(app.locator('aside [aria-label="Сделки 1"]')).toBeVisible();
  await expect(app.locator("aside .hints")).toContainText("Созвон");
});
test("Недельный календарь записывает касание на выбранную дату", async ({
  app,
}) => {
  await nav(app, "Партнёры");
  await app.getByText("Календарь", { exact: true }).click();
  await app.getByLabel("Назад на неделю").click();
  await app.getByRole("button", { name: /Анна Белова 07.12/ }).click();
  const form = app.getByRole("dialog");
  await expect(form.getByLabel("Дата контакта")).toHaveValue("2026-12-07");
  await form.getByLabel("Результат").selectOption("Встреча");
  await save(app);
  await expect(
    app.getByRole("button", { name: /Анна Белова 07.12/ }),
  ).toContainText("🤝");
  await app.getByLabel("Вперёд на неделю").click();
  await expect(app.getByLabel("Вперёд на неделю")).toBeDisabled();
  await app.getByText("К списку").click();
  await app.locator(".entry").first().click();
  await expect(app.locator('aside [aria-label="Встречи 5"]')).toBeVisible();
  await expect(app.locator("aside .gap")).toContainText("7 дн.");
});
test("Старое хранилище сохраняет записи без вымышленных результатов", async ({
  app,
}) => {
  await app.evaluate(() => {
    const key = "polyana-demo-v1",
      db = JSON.parse(localStorage.getItem(key)!);
    delete db.work;
    db.people.forEach((p: { assigned?: boolean }) => delete p.assigned);
    db.people[0].name = "Прежняя запись";
    localStorage.setItem(key, JSON.stringify(db));
  });
  await app.reload();
  await app.locator(".entry").filter({ hasText: "Прежняя запись" }).click();
  await expect(app.locator("aside .rank")).toContainText("Новичок");
  await expect(app.locator('aside [aria-label="Сделки 0"]')).toBeVisible();
  await app.getByText("+ Результат").click();
  await save(app);
  await expect(app.locator("aside .rank")).toContainText("Бронзовый");
  await app.reload();
  await expect(app.locator("aside h2")).toHaveText("Прежняя запись");
  await expect(app.locator("aside .rank")).toContainText("Бронзовый");
});
test("План не меняет статистику до проведения презентации", async ({ app }) => {
  await openAnna(app);
  await app.getByText("+ Результат").click();
  const form = app.getByRole("dialog");
  await form
    .getByRole("combobox", { name: "Событие", exact: true })
    .selectOption("Презентация");
  await form.getByLabel("Статус события").selectOption("Запланировано");
  await form.getByLabel("Дата события").fill("2026-12-15");
  await form.getByLabel("Комментарий").fill("Тестовая планёрка");
  await save(app);
  await expect(app.locator('aside [aria-label="Презентации 1"]')).toBeVisible();
  await app.locator("summary").filter({ hasText: "События" }).click();
  await app
    .locator(".resultRow")
    .filter({ hasText: "Тестовая планёрка" })
    .click();
  await form.getByLabel("Статус события").selectOption("Проведено");
  await save(app);
  await expect(form).toBeVisible();
  await form.getByLabel("Дата события").fill("2026-12-14");
  await save(app);
  await expect(app.locator('aside [aria-label="Презентации 2"]')).toBeVisible();
  await expect(app.locator('aside [aria-label="Встречи 5"]')).toBeVisible();
});
test("Сброс после результата у нового партнёра не ломает карточки", async ({
  app,
}) => {
  await nav(app, "Партнёры");
  await app.locator(".heading .primary").click();
  const form = app.getByRole("dialog");
  await form.getByLabel("Имя и фамилия").fill("Новый брокер");
  await save(app);
  await app.getByText("+ Результат").click();
  await save(app);
  await expect(app.locator("aside .rank")).toContainText("Бронзовый");
  await app.locator(".reset").click();
  await form.getByRole("button", { name: "Сбросить" }).click();
  await openAnna(app);
  await app.getByText("+ Результат").click();
  await expect(form).toContainText("Анна Белова");
});
test("Демо содержит разные истории и общую базу для всех ссылок", async ({
  app,
}) => {
  await app.goto("/?demo=team");
  await openAnna(app);
  await expect(app.locator("aside .promise")).toHaveCount(3);
  await expect(app.locator('aside [aria-label="Созвоны 5"]')).toBeVisible();
  await expect(app.locator("aside .rank")).toContainText("Золотой");
  await nav(app, "Партнёры");
  await app.locator(".entry").filter({ hasText: "Алиса Полева" }).click();
  await expect(app.locator("aside .promise")).toHaveCount(4);
  await expect(app.locator('aside [aria-label="Созвоны 7"]')).toBeVisible();
  await expect(app.locator("aside .rank")).toContainText("Платиновый");
  await app.getByText("+ Результат").click();
  await save(app);
  await app.reload();
  await expect(app.locator("aside h2")).toHaveText("Алиса Полева");
  await app.goto("/");
  await nav(app, "Партнёры");
  await app.locator(".entry").filter({ hasText: "Алиса Полева" }).click();
  await expect(app.locator('aside [aria-label="Фиксации 6"]')).toBeVisible();
});
test("Восемь цветов строк сохраняются при выборе для рассылки и в календаре", async ({
  app,
}) => {
  await nav(app, "Партнёры");
  const colors = () =>
    app
      .locator(".tierRow")
      .evaluateAll((rows) =>
        rows.map((r) => getComputedStyle(r).backgroundColor),
      );
  const before = await colors();
  expect(new Set(before).size).toBe(8);
  expect(before).not.toContain("rgba(0, 0, 0, 0)");
  await app.locator(".stale input").check();
  expect(await colors()).toEqual([before[0], before[4], before[8]]);
  await app.locator(".stale input").uncheck();
  await app.getByLabel("Выбрать Анна Белова").check();
  await app.mouse.move(1, 1);
  expect(await colors()).toEqual(before);
  await app.getByText("Календарь", { exact: true }).click();
  expect(await colors()).toEqual(before);
});
