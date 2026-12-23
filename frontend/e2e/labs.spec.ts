import { expect, test, type Page } from "@playwright/test";

/** Solve every step of every lab in the real page: real Python in the browser, the real API, a fake AI provider. */
const ADMIN = { email: "admin@e2e.test", password: "e2e-password-123" };
type Step = { id: string; kind: string; title: string; starter?: string; solution?: string; lines?: string[]; options?: string[] };

test.describe.configure({ mode: "parallel" });
let token = "";

test.beforeAll(async ({ request }) => {
  await request.post("/api/admin/login", { data: ADMIN });
  const settings = await (await request.get("/api/admin/settings")).json();
  if (settings.block_paste) await request.put("/api/admin/settings", { data: { ...settings, block_paste: false } });
  token = (await (await request.get("/api/admin/learners")).json()).learners[0].token;
});

function gapValues(template: string, solution: string) {
  const parts = template.replace(/\n$/, "").split("____");
  const values: string[] = [];
  let at = parts[0].length;
  for (let i = 1; i < parts.length; i++) {
    const end = i === parts.length - 1 ? solution.replace(/\n$/, "").length - parts[i].length : solution.indexOf(parts[i], at);
    values.push(solution.slice(at, end));
    at = end + parts[i].length;
  }
  return values;
}

async function solve(page: Page, step: Step) {
  const check = page.getByRole("button", { name: "Check", exact: true });
  if (step.kind === "predict") {
    for (const option of step.options!) {
      await page.getByRole("radio", { name: option, exact: true }).click();
      const [res] = await Promise.all([page.waitForResponse((r) => r.url().endsWith(`/steps/${step.id}`)), check.click()]);
      if ((await res.json()).ok) return;
    }
    throw new Error(`No option was right for ${step.id}`);
  }
  if (step.kind === "explain") {
    await page.getByLabel("Your answer").fill("It guesses the next word from what it has seen, so I check the facts myself.");
    await page.getByRole("button", { name: "Save my answer" }).click();
    return;
  }
  if (step.kind === "gaps") {
    const values = gapValues(step.starter!, step.solution!);
    for (let i = 0; i < values.length; i++) await page.getByLabel(`Gap ${i + 1}`, { exact: true }).fill(values[i]);
  } else if (step.kind === "order") {
    const lines = step.solution!.replace(/\n$/, "").split("\n").filter(Boolean);
    for (const line of lines) {
      const tray = page.getByRole("list", { name: "Lines to place" }).getByRole("button");
      const texts = await tray.allTextContents();
      await tray.nth(texts.findIndex((t) => t === line.trim())).click();
    }
  } else {
    await page.locator(".cm-content").click();
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.press("Delete");
    await page.keyboard.insertText(step.solution!);
  }
  await check.click();
}

for (let week = 1; week <= 9; week++) {
  test(`week ${week}: every step can be solved in the browser`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.addInitScript((t) => localStorage.setItem(`akada2-${t}-chosen`, "1"), token);
    await page.goto(`/learn/${token}/lab/${week}`);
    const skip = page.getByRole("button", { name: "Skip for now" });
    const ready = page.getByText("Python ready");
    await expect(skip.or(ready).first()).toBeVisible({ timeout: 60_000 });
    if (await skip.isVisible()) await skip.click();
    await expect(ready).toBeVisible({ timeout: 60_000 });
    const lab = async () => (await page.request.get(`/api/learner/${token}/labs/${week}`)).json();
    const ids = (await lab()).steps.map((s: Step) => s.id) as string[];
    for (let i = 0; i < ids.length; i++) {
      const now = await lab(); // read it again: later steps use the agent's new name
      if (now.passed.includes(ids[i])) continue;
      const button = page.getByRole("button", { name: new RegExp(`^Step ${i + 1}:`) });
      await expect(button, `step ${ids[i]} opens`).toBeEnabled();
      await button.click();
      await solve(page, now.steps[i]);
      await expect(button, `step ${ids[i]} passes`).toHaveAttribute("aria-label", /passed$/, { timeout: 30_000 });
      const dialog = page.getByRole("dialog", { name: `Week ${week} done` });
      await dialog.waitFor({ timeout: 700 }).then(() => page.keyboard.press("Escape")).catch(() => {});
    }
    expect((await lab()).week_done).toBe(true);
  });
}
