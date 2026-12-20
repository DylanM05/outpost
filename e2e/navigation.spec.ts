import { expect } from "@playwright/test";
import { fitsScreen, startGame, test } from "./station";

test.beforeEach(async ({ page }) => startGame(page));

test("station header stays centered and controls stay clear of GitHub", async ({ page }) => {
  const header = page.getByRole("banner");
  const github = header.getByRole("link", { name: /source code on GitHub/ });
  for (const focus of [false, true]) {
    if (focus) {
      await page.locator("summary").filter({ hasText: "Progress" }).click();
      await page.getByRole("button", { name: /Focus mode/ }).click();
      await expect(page.getByRole("button", { name: "Exit focus" })).toBeVisible();
    }
    await expect(github).toBeVisible();
    const geometry = await github.evaluate(link => {
      const box = link.getBoundingClientRect();
      const controls = [...link.closest("header")!.querySelectorAll("button, summary, .wordmark")];
      const clashes = controls.filter(control => {
        if (!control.checkVisibility()) return false;
        const r = control.getBoundingClientRect();
        return r.width && r.height && r.right > box.left && r.left < box.right &&
          r.bottom > box.top && r.top < box.bottom;
      });
      return { offset: Math.abs(box.left + box.width / 2 - innerWidth / 2),
        clashes: clashes.map(control => control.textContent), overflow: document.body.scrollWidth - innerWidth };
    });
    expect(geometry.offset).toBeLessThanOrEqual(1);
    expect(geometry.clashes).toEqual([]);
    expect(geometry.overflow).toBeLessThanOrEqual(1);
  }
});

test("dialogs support navigation and return focus to the opener", async ({ page }) => {
  for (const [trigger, title, section] of [
    [/^Skills/, "Skills", "Evidence guide"],
    [/^Engineer dossier/, "Engineer dossier", "Identity"],
    [/^Orders and supply depot/, "Supply depot", "Supplies"],
    [/^Locker$/, "Supply depot", "Locker"],
  ] as const) {
    const opener = page.getByRole("button", { name: trigger });
    await opener.click();
    const panel = page.getByRole("dialog", { name: title });
    await fitsScreen(panel);
    const button = panel.getByRole("button", { name: section, exact: true });
    if (section !== "Locker") await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(opener).toBeFocused();
  }
  const progress = page.locator("summary").filter({ hasText: "Progress" });
  await progress.click();
  const settings = page.getByRole("region", { name: "Progress and settings" });
  await fitsScreen(settings);
  await settings.getByRole("button", { name: "Close progress and settings" }).click();
  await expect(progress).toBeFocused();
});

test("Atlas supports keyboard path changes, projects, search and locked repairs", async ({ page }) => {
  const opener = page.getByRole("button", { name: /^Open station atlas/ });
  await opener.click();
  const atlas = page.getByRole("dialog", { name: "Station atlas" });
  await fitsScreen(atlas);
  await atlas.getByRole("tab", { name: /^Python/ }).press("ArrowRight");
  await expect(atlas.getByRole("tab", { name: /^JavaScript/, selected: true })).toBeFocused();
  for (const name of ["List", "Projects", "Map"]) {
    const mode = atlas.getByRole("button", { name, exact: true });
    await mode.click();
    await expect(mode).toHaveAttribute("aria-pressed", "true");
  }
  const search = atlas.getByRole("searchbox");
  await search.fill("recover-the-archive");
  await expect(atlas.getByRole("button", { name: /Recover the archive/i })).toBeDisabled();
  await search.fill("wake-terminal");
  await expect(atlas.getByRole("button", { name: /Wake the terminal/ })).toBeEnabled();
  await search.press("Enter");
  await expect(atlas).toBeHidden();
  await expect(opener).toBeFocused();
});
