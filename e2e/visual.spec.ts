import { test, expect, nav, openAnna, contact } from "./fixture";
import type { Page } from "@playwright/test";
async function snapshot(page: Page, name: string) {
  await page.mouse.move(1, 1);
  // Vuetify removes its click ripple after a timer, even with CSS animations disabled.
  await expect(page.locator(".v-ripple__container")).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await expect(page).toHaveScreenshot(name + ".png");
}
test("План и выбранный партнёр", async ({ app }, info) => {
  await snapshot(app, "today");
  if (info.project.name === "mobile") {
    await openAnna(app);
    await snapshot(app, "partner");
  }
});
test("Форма контакта", async ({ app }) => {
  await openAnna(app);
  await contact(app);
  await snapshot(app, "contact");
});
test("Партнёры без личного контакта", async ({ app }) => {
  await nav(app, "Партнёры");
  await app.locator(".stale input").check();
  await expect(app.locator(".row")).toHaveCount(3);
  await snapshot(app, "partners");
});
test("Массовая отметка", async ({ app }) => {
  await nav(app, "Партнёры");
  await app.getByLabel("Выбрать Анна Белова").check();
  await app.getByLabel("Выбрать Олег Ветров").check();
  await snapshot(app, "selection");
  await app.getByRole("button", { name: "Разослать выбранным · 2" }).click();
  await snapshot(app, "broadcast");
});
test("Журнал", async ({ app }) => {
  await nav(app, "Журнал");
  await snapshot(app, "history");
});
test("Календарь партнёров", async ({ app }) => {
  await nav(app, "Партнёры");
  await app.getByText("Календарь", { exact: true }).click();
  await snapshot(app, "calendar");
});
test("Результат показа", async ({ app }) => {
  await openAnna(app);
  await app.getByText("+ Результат").click();
  await app
    .getByRole("combobox", { name: "Событие", exact: true })
    .selectOption("Показ");
  await snapshot(app, "result");
});
