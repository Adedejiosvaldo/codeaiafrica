import { adminApi } from "./admin";
import { expect, test } from "@playwright/test";

/** After nine labs: the learner's own agent, the certificate, and what a teaching assistant sees. */

test("the learner chats with the agent they built, allows a risky action, and takes it home", async ({ page }) => {
  await page.context().addCookies((await (await adminApi()).storageState()).cookies);
  const token = (await (await page.request.get("/api/admin/learners")).json()).learners[0].token;
  await page.goto(`/learn/${token}/agent`);
  await expect(page.getByPlaceholder("Type a message")).toBeVisible({ timeout: 60_000 });
  const box = page.getByLabel(/^Message /);
  await box.fill("Please add photosynthesis to my plan for Monday");
  await box.press("Enter");
  await expect(page.getByText(/Your code blocked it/)).toBeVisible();
  await page.getByRole("button", { name: "Allow it this time" }).click();
  await expect(page.getByRole("log").getByText(/Done: photosynthesis/).first()).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download my agent" }).click()]);
  expect(download.suggestedFilename()).toMatch(/\.zip$/);
});

test("the certificate waits for the learner to explain their agent", async ({ page }) => {
  await page.context().addCookies((await (await adminApi()).storageState()).cookies);
  const settings = await (await page.request.get("/api/admin/settings")).json();
  await page.request.put("/api/admin/settings", { data: { ...settings, certificates_open: true, explanation_required: true } });
  const learner = (await (await page.request.get("/api/admin/learners")).json()).learners[0];
  await page.goto(`/learn/${learner.token}/certificate`);
  await page.getByLabel("Link to your recording").fill("https://youtu.be/example");
  await page.getByRole("button", { name: "Send my link" }).click();
  await expect(page.getByRole("button", { name: "Change my link" })).toBeVisible();
  await page.goto("/admin/learners?tab=explanations");
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page.getByText(/^Confirmed/)).toBeVisible();
  await page.goto(`/learn/${learner.token}/certificate`);
  await expect(page.getByRole("button", { name: /Print|Save/ }).first()).toBeVisible();
});

test("a teaching assistant sees a shorter menu", async ({ page }) => {
  const admin = await adminApi();
  const ta = { email: "ta@e2e.test", password: "ta-password-123" };
  await admin.post("/api/admin/team", { data: { ...ta, name: "Tobi", role: "ta" } });
  await page.request.post("/api/admin/login", { data: ta });
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Hello, Tobi" })).toBeVisible();
  const menu = page.locator("aside nav").getByRole("link");
  await expect(menu).toHaveText(["Home", "Learners"]);
});
