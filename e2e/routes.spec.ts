import { test, expect, nav } from "./fixture";
test("Вкладки задач и история браузера", async ({ app }) => {
  await app.getByRole("tab", { name: /Позже/ }).click();
  await app.reload();
  await expect(app.getByRole("tab", { name: /Позже/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await nav(app, "Журнал");
  await app.locator(".search input").fill("Орлова");
  await app.reload();
  await expect(app.locator(".search input")).toHaveValue("Орлова");
  await app.goBack();
  await expect(app.getByRole("tab", { name: /Позже/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await app.goForward();
  await expect(app.locator(".search input")).toHaveValue("Орлова");
});
test("Маршрут календаря с неделей, фильтром и карточкой", async ({ app }) => {
  await nav(app, "Партнёры");
  await app.getByLabel("Уровень партнёра").selectOption("Остывший");
  await app.locator(".stale input").check();
  await app.getByText("Календарь", { exact: true }).click();
  await app.getByLabel("Назад на неделю").click();
  await app.locator(".calName").click();
  await app.reload();
  await expect(app.locator("aside h2")).toHaveText("Вера Соколова");
  await app.goBack();
  await expect(app.locator(".calName")).toHaveCount(1);
  await expect(app.getByLabel("Уровень партнёра")).toHaveValue("Остывший");
  await expect(app.locator(".stale input")).toBeChecked();
  await expect(app.locator(".calendar")).toContainText("01.12 — 07.12");
});
test("Ссылка на отсутствующего партнёра возвращает список", async ({ app }) => {
  await app.goto("/#/partners/partner/999");
  await expect(
    app.getByRole("heading", { name: "Партнёры", exact: true }),
  ).toBeVisible();
  await expect(app.locator(".entry")).toHaveCount(10);
  await expect(app).toHaveURL(/#\/partners$/);
});
test("Старый team подхватывается один раз, основной набор сохраняется до подтверждения сброса", async ({
  app,
}) => {
  await app.evaluate(() => {
    const old = JSON.parse(localStorage.getItem("polyana-demo-v1")!);
    old.people[0].name = "Сохранённый партнёр";
    localStorage.setItem("polyana-team-v1", JSON.stringify(old));
    localStorage.removeItem("polyana-demo-v1");
  });
  await app.reload();
  await expect(app.locator(".row").first()).toContainText(
    "Сохранённый партнёр",
  );
  await app.goto("/?demo=team");
  await app.locator(".reset").click();
  await app.keyboard.press("Escape");
  await expect(app.locator(".row").first()).toContainText(
    "Сохранённый партнёр",
  );
  await app.locator(".reset").click();
  await app
    .getByRole("dialog")
    .getByRole("button", { name: "Сбросить" })
    .click();
  await app.reload();
  await expect(app.locator(".row").first()).toContainText("Анна Белова");
  await app.goto("/?demo=local");
  await expect(app.locator(".row").first()).toContainText("Анна Белова");
});
