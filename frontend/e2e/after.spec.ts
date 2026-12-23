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

test("an accepted person confirms their place by paying, and another asks for a waiver", async ({ page }) => {
  const admin = await adminApi();
  const before = await (await admin.get("/api/admin/settings")).json();
  await page.context().addCookies((await admin.storageState()).cookies);
  // The team turns the fee on in Settings, and can't until the bank details are there
  await page.goto("/admin/settings");
  await page.getByRole("switch").nth(1).click();
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText(/Add the bank and account name/)).toBeVisible();
  await page.getByLabel("Bank", { exact: true }).fill("Example Bank");
  await page.getByLabel("Account number").fill("0123456789");
  await page.getByLabel("Account name").fill("Akada Labs");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Settings saved")).toBeVisible();

  const tokens: string[] = [];
  for (const [name, occupation] of [["Payer Person", "working"], ["Waiver Person", "student"]]) {
    const email = `${name.split(" ")[0].toLowerCase()}@example.com`;
    await admin.post("/api/applications", { data: { name, email, whatsapp: "0803 123 4567", is_adult: true, city: "Jos", country: "Nigeria", occupation, device: "phone_only",
      live_sessions: "yes", lab_hours: "2_4", coded_before: "never", problem: "Traders near me lose track of who owes them money.", commits: true, consent: true } });
    const row = (await (await admin.get("/api/admin/applications")).json()).find((a: { email: string }) => a.email === email);
    tokens.push((await (await admin.patch(`/api/admin/applications/${row.id}`, { data: { status: "accepted" } })).json()).learner_token);
  }
  await page.goto("/");
  await expect(page.getByText(/commitment fee of ₦1,000/).first()).toBeVisible();

  await page.goto(`/learn/${tokens[0]}/lab/1`); // a lab link leads to the payment page
  await expect(page.getByRole("heading", { name: "You have a place, Payer." })).toBeVisible();
  await expect(page.getByText("₦2,500").first()).toBeVisible();
  await page.getByLabel("Name on the account you paid from").fill("P Person");
  await page.getByRole("button", { name: "I've paid" }).click();
  await expect(page.getByRole("heading", { name: /checking your payment/ })).toBeVisible();

  await page.goto(`/learn/${tokens[1]}`);
  await page.getByRole("button", { name: "Ask for a waiver" }).click();
  await page.getByLabel("Why can't you pay the fee?").fill("please");
  await page.getByRole("button", { name: "Send my request" }).click();
  await expect(page.getByText(/Tell us a bit more/)).toBeVisible();
  await page.getByLabel("Why can't you pay the fee?").fill("I'm in final year and paying my own fees, so there's nothing left this month.");
  await page.getByRole("button", { name: "Send my request" }).click();
  await expect(page.getByRole("heading", { name: /got your request/ })).toBeVisible();

  await page.goto("/admin/admissions?tab=payments");
  await page.getByRole("button", { name: "Money received" }).click();
  await expect(page.getByText(/received from 1 person/)).toBeVisible();
  await page.getByRole("button", { name: "Approve waiver" }).click();
  await expect(page.getByText(/1 waived/)).toBeVisible();
  for (const token of tokens) {
    await page.goto(`/learn/${token}`);
    await expect(page.getByRole("heading", { name: /(Payer|Waiver)\./ })).toBeVisible();
  }
  await admin.put("/api/admin/settings", { data: before });
});
