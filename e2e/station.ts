import { expect, test as base, type Locator, type Page } from "@playwright/test";

export const test = base.extend({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await use(page);
    expect(errors, "uncaught browser errors").toEqual([]);
  },
});

export async function startGame(page: Page) {
  await page.goto("/");
  const next = page.getByRole("button", { name: "Continue" });
  await next.click();
  await page.getByText("I've never written code").click();
  await next.click();
  await page.getByRole("button", { name: "Start the first mission" }).click();
  await page.getByRole("button", { name: "Skip tour" }).click();
  await page.evaluate(() => document.fonts.ready);
}

export async function fitsScreen(panel: Locator) {
  await expect(panel).toBeVisible();
  await expect.poll(() => panel.evaluate(element => {
    const rect = element.getBoundingClientRect();
    return rect.left >= -1 && rect.right <= innerWidth + 1 &&
      rect.top >= -1 && rect.bottom <= innerHeight + 1 &&
      element.scrollWidth <= element.clientWidth + 1;
  }), { message: 'Panel should fit the viewport without horizontal scrolling' }).toBe(true);
}
