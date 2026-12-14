import { test as base, expect, type Page } from "@playwright/test";
export { expect };
export const test = base.extend<{ app: Page }>({
  app: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.clock.setFixedTime(new Date("2026-12-14T05:00:00Z"));
    await page.goto("/");
    await expect(page.locator(".row")).toHaveCount(7);
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    await use(page);
    expect(errors).toEqual([]);
  },
});
export const nav = (p: Page, label: string) =>
  p.getByRole("navigation").getByRole("button", { name: label }).click();
export const openAnna = (p: Page) =>
  p
    .getByRole("button", { name: /Отправить макеты для сторис.*Анна Белова/ })
    .click();
export const contact = (p: Page) =>
  p.locator("aside").getByRole("button", { name: "Записать контакт" }).click();
export const save = (p: Page) =>
  p.getByRole("dialog").getByRole("button", { name: "Сохранить" }).click();
