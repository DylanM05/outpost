import { readFileSync, readdirSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { startGame, test } from "./station";

async function showEditor(page: Page, name: "Code" | "Predict") {
  const tabs = page.getByRole("group", { name: "Workspace panels" });
  if (await tabs.isVisible()) await tabs.getByRole("button", { name, exact: true }).click();
}

async function submitPython(page: Page, source: string) {
  await showEditor(page, "Code");
  const editor = page.locator('.cm-content[contenteditable="true"]');
  await editor.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText(source);
  await page.getByRole("button", { name: /^Submit/ }).click();
}

async function chooseAgenticWork(page: Page) {
  await page.locator('input[name="track"][value="agents"]').check();
  await page.getByRole("button", { name: "Continue" }).click();
  // The next step scrolls to the top and focuses its heading a frame later.
  // On a phone, a click before then can miss.
  await expect(page.getByRole("heading", { name: "How much have you coded?" })).toBeFocused();
  await page.locator('input[name="experience"][value="small-programs"]').check();
}

test("skipping the guide leaves the station header and mission in view", async ({ page }) => {
  await startGame(page);
  await expect(page.getByRole("banner")).toBeInViewport({ ratio: 0.99 });
  await expect(page.getByRole("heading", { name: "Wake the terminal" })).toBeInViewport();
});

test("a first repair shows the next action and preserves the next draft and skill evidence", async ({ page }) => {
  await startGame(page);
  await submitPython(page, 'print("KR-7 terminal online")');
  const next = page.getByRole("button", { name: /Next mission.*Read before you run/ });
  await expect(next).toBeInViewport({ ratio: 0.99, timeout: 20_000 });
  await expect(page.getByRole("heading", { name: "Repair done" })).toBeInViewport();
  if (page.viewportSize()!.width <= 1240) {
    await expect(page.getByRole("region", { name: "Mission alerts" })).toBeHidden();
    await expect(page.getByText(/^Mission rewards/)).toBeVisible();
  }
  await next.click();
  await expect(page.getByRole("heading", { name: "Read before you run" })).toBeFocused();
  await showEditor(page, "Predict");
  const prediction = page.getByLabel("Your prediction");
  await prediction.fill("KR-7 maintenance terminal");
  await expect.poll(() => page.evaluate(() =>
    JSON.parse(localStorage.getItem("outpost.save")!).drafts["read-before-you-run"]
  )).toBe("KR-7 maintenance terminal");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Read before you run" })).toBeVisible();
  await showEditor(page, "Predict");
  await expect(prediction).toHaveValue("KR-7 maintenance terminal");
  await page.getByRole("button", { name: /^Skills/ }).click();
  const skills = page.getByRole("dialog", { name: "Skills" });
  await skills.getByRole("searchbox").fill("Wake the terminal");
  const output = skills.locator("summary").filter({ hasText: "Printing output" });
  await expect(output).toContainText("Practiced");
  await expect(skills.getByRole("button", { name: "Wake the terminal" })).toBeEnabled();
});

test("a returning beginner unlocks the Survey office and can restore that progress", async ({ page }) => {
  // Restore an ordinary save immediately before the finale. Keep debug unlocks off.
  const dir = "src/content/act1";
  const ids = readdirSync(dir).filter(file => file.endsWith(".md"))
    .map(file => readFileSync(dir + "/" + file, "utf8").match(/^id: (.+)$/m)![1]);
  const pass = { at: new Date().toISOString(), support: "guided", submits: 1, hintsUsed: 0, viaAssessment: false };
  const backup = {
    version: 1, profile: { experience: "new", background: [], support: "guided" },
    currentMission: "restart-outpost", drafts: {}, hintsRevealed: {}, submits: {}, reviews: {},
    missionSupport: {}, solutionsViewed: {}, confidenceLog: [],
    completions: Object.fromEntries(ids.filter(id => id !== "restart-outpost").map(id => [id, [pass]])),
  };
  await page.goto("/");
  page.once("dialog", dialog => dialog.accept());
  await page.locator('input[type="file"]').setInputFiles({
    name: "progress.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(backup)),
  });
  await expect(page.getByRole("heading", { name: "Restart the outpost" })).toBeVisible();
  await page.getByRole("button", { name: /^Open station atlas/ }).click();
  const atlas = page.getByRole("dialog", { name: "Station atlas" });
  await atlas.getByRole("searchbox").fill("count-the-checks");
  await expect(atlas.getByRole("button", { name: /Count the checks/ })).toBeDisabled();
  await atlas.getByRole("button", { name: "Close", exact: true }).click();
  await submitPython(page, [
    "def diagnose(log):",
    "    errors = {}",
    "    for line in log:",
    "        _, level, system, *_ = line.split()",
    "        if level == 'ERROR':",
    "            errors[system] = errors.get(system, 0) + 1",
    "    return errors",
  ].join("\n"));
  const next = page.getByRole("button", { name: /Next mission.*Count the checks/ });
  await next.click({ timeout: 20_000 });
  const title = page.getByRole("heading", { name: "Count the checks" });
  await expect(title).toBeVisible();
  await page.locator("summary").filter({ hasText: "Progress" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download a backup" }).click();
  const path = await (await download).path();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /^Open station atlas/ }).click();
  await atlas.getByRole("searchbox").fill("wake-terminal");
  await atlas.getByRole("button", { name: /Wake the terminal/ }).click();
  await expect(page.getByRole("heading", { name: "Wake the terminal" })).toBeVisible();
  await page.locator("summary").filter({ hasText: "Progress" }).click();
  const restore = page.locator('.menu-panel input[type="file"]');
  await restore.setInputFiles({ name: "broken.json", mimeType: "application/json", buffer: Buffer.from("{") });
  await expect(page.getByText(/nothing was changed/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Wake the terminal" })).toBeVisible();
  page.once("dialog", dialog => dialog.accept());
  await restore.setInputFiles(path);
  await expect(title).toBeVisible();
  await page.reload();
  await expect(title).toBeVisible();
});

test("starting with Agentic work keeps Continue on that path", async ({ page }) => {
  await page.goto("/");
  await chooseAgenticWork(page);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Continue will take you through Agentic work")).toBeVisible();
  await page.locator("form.intake button[type=submit]").click();
  await expect.poll(() => page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem("outpost.save") ?? "{}");
    return [save.currentMission, save.profile?.route];
  })).toEqual(["follow-one-run", "off"]);

  // Someone who then turns the route on keeps it when they redo setup.
  await page.evaluate(() => {
    const { profile: _, ...save } = JSON.parse(localStorage.getItem("outpost.save")!);
    localStorage.setItem("outpost.save", JSON.stringify({ ...save, profile: null, routeChoice: "job-ready" }));
  });
  await page.reload();
  await chooseAgenticWork(page);
  // Their engineer exists already, so experience is the last step.
  await page.locator("form.intake button[type=submit]").click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("outpost.save")!).profile?.route)).toBe("job-ready");
});
