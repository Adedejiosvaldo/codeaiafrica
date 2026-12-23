import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

const ADMIN = { email: "admin@e2e.test", password: "e2e-password-123" };

async function adminApi(request: APIRequestContext) {
  await request.post("/api/admin/login", { data: ADMIN });
  return request;
}

async function openApplications(request: APIRequestContext) {
  const s = await (await request.get("/api/admin/settings")).json();
  await request.put("/api/admin/settings", { data: { ...s, applications_open: true, applications_close: "31 January 2027" } });
}

async function typeCode(page: Page, code: string) {
  await page.locator(".cm-content").click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.press("Delete");
  await page.keyboard.insertText(code);
}

test.describe.serial("Akada Labs", () => {
  let token = "";

  test("someone applies through the form", async ({ page, request }) => {
    await openApplications(await adminApi(request));
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Build your own AI tool/ })).toBeVisible();
    await page.getByRole("link", { name: "Apply free" }).first().click();
    await page.getByLabel("Full name").fill("Ada Obi");
    await page.getByLabel("Email").fill("ada@example.com");
    await page.getByLabel("WhatsApp number").fill("0803 123 4567");
    await page.getByLabel("City").fill("Enugu");
    await page.getByText("Yes, I'm 18 or older").click();
    await page.getByText("University student").click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByText("Own laptop").click();
    await page.getByText("Yes, every week").click();
    await page.getByText("2–4 hours").click();
    await page.getByText("Never", { exact: true }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByLabel("What problem would you like to solve with AI?").fill("Traders in my market can't see when food prices will rise.");
    await page.getByText("Yes, I commit").click();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Please agree to the privacy notice")).toBeVisible();
    await page.locator("#f-consent").check();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Send application" }).click();
    await expect(page.getByRole("heading", { name: /Application sent/ })).toBeVisible();
  });

  test("an admin scores and accepts the application", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("Email").fill(ADMIN.email);
    await page.getByLabel("Password").fill(ADMIN.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: /^Hello/ })).toBeVisible();
    await page.getByRole("link", { name: /application to score/ }).click();  // the to-do list leads straight to the work
    await page.getByText("Ada Obi").first().click();
    const panel = page.getByRole("dialog");
    await panel.getByRole("button", { name: "3", exact: true }).click();
    await expect(panel.getByText("10/10")).toBeVisible();
    await panel.getByRole("button", { name: "Accepted", exact: true }).click();
    const link = panel.locator("code", { hasText: "/learn/" });
    await expect(link).toBeVisible();
    token = (await link.innerText()).split("/learn/")[1].trim();
    expect(token.length).toBeGreaterThan(10);
  });

  test("the learner picks what their agent does, and passes the first steps of week 1", async ({ page }) => {
    await page.goto(`/learn/${token}`);
    await expect(page.getByRole("heading", { name: /Ada/ })).toBeVisible();
    await page.goto(`/learn/${token}/lab/1`);
    await page.getByRole("button", { name: /study/i }).click();
    await expect(page.getByText("Python ready")).toBeVisible({ timeout: 60_000 });
    await page.getByRole("button", { name: "Check" }).click();  // the starter is unfinished on purpose
    await expect(page.getByRole("status").filter({ hasText: "Swap YOUR NAME" })).toBeVisible();
    await typeCode(page, 'print(ask("Say hello to Ada in one short sentence."))');
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByText("Step passed.")).toBeVisible();
    await page.getByRole("button", { name: "Next step" }).last().click();
    await page.getByRole("radio", { name: "Nothing" }).click();
    await page.getByRole("button", { name: "Check" }).click();
    await page.getByRole("radio", { name: "Kano", exact: true }).click();
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByText("Yes, that's right.")).toBeVisible();
  });

  test("code pasted from outside is stopped, and code from the lab isn't", async ({ page }) => {
    await page.goto(`/learn/${token}/lab/1`);
    await page.getByRole("button", { name: /^Step 1:/ }).click();
    await expect(page.locator(".cm-content")).toContainText("Say hello to Ada");  // it came back from their account
    const paste = (text: string) => page.locator(".cm-content").evaluate((el, t) => {
      (el as HTMLElement).focus();
      const data = new DataTransfer();
      data.setData("text/plain", t);
      el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    }, text);
    await paste("def answer_from_somewhere_else(): return 42");
    await expect(page.getByText("Try typing this one yourself. It helps it stick.")).toBeVisible();
    await expect(page.locator(".cm-content")).not.toContainText("somewhere_else");
    await page.keyboard.insertText("def dropped_in_by_a_phone_keyboard_all_at_once(): return 42");
    await expect(page.locator(".cm-content")).not.toContainText("phone_keyboard");
    await paste('print("')
    await expect(page.locator(".cm-content")).toContainText('print("print(');
  });

  test("the helper answers, and a question reaches the team", async ({ page, request }) => {
    await page.goto(`/learn/${token}/lab/1`);
    await page.getByRole("button", { name: "I'm stuck" }).click();
    const sheet = page.getByRole("dialog");
    await sheet.getByLabel("Your question").fill("What does the gap mean?");
    await sheet.getByRole("button", { name: "Get a hint" }).click();
    await expect(sheet.getByText("See what the helper did")).toBeVisible();
    await sheet.getByLabel("Your question").fill("Please can a person explain?");
    await sheet.getByRole("button", { name: "Ask the team" }).click();
    await expect(sheet.getByText("Sent to the team")).toBeVisible();
    const waiting = await (await (await adminApi(request)).get("/api/admin/help")).json();
    expect(waiting.items[0].question).toBe("Please can a person explain?");
  });

  test("on a phone the lab is one column, with code keys", async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
    await page.goto(`/learn/${token}/lab/1`);
    await page.getByRole("button", { name: /^Step 1:/ }).click();
    await page.locator(".cm-content").click();
    const keys = page.getByRole("toolbar", { name: "Code keys" });
    await expect(keys).toBeVisible();
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.press("Delete");
    await page.keyboard.type("x");
    await keys.getByRole("button", { name: "Type =" }).click();
    await keys.getByRole("button", { name: "Type (" }).click();
    await page.keyboard.type("1");
    await keys.getByRole("button", { name: "Type )" }).click();  // steps over the bracket that's already there
    await expect(page.locator(".cm-line").first()).toHaveText("x=(1)");
    await keys.getByRole("button", { name: "Undo" }).click();
    for (const path of ["", "/agent", "/path", "/week/1", "/lab/1"]) {
      await page.goto(`/learn/${token}${path}`);
      await expect(page.getByRole("heading").first()).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `width of ${path || "home"}`).toBeLessThanOrEqual(360);
    }
    await page.close();
  });

  test("the admin finds the learner, answers, and old links still work", async ({ page }) => {
    await page.request.post("/api/admin/login", { data: ADMIN });
    await page.goto("/admin/feedback");
    await expect(page).toHaveURL(/learners\?tab=reflections/);
    await page.goto("/admin/learners?tab=help");
    await page.getByLabel("Answer Ada Obi").fill("Of course. Look at the word before the brackets.");
    await page.getByRole("button", { name: "Send answer" }).click();
    await expect(page.getByText("No questions waiting")).toBeVisible();
    await page.goto("/admin/learners");
    await page.getByRole("link", { name: "Ada Obi" }).click();
    await page.getByLabel("New note").fill("Free in the evenings");
    await page.getByRole("button", { name: "Add note" }).click();
    await expect(page.locator("li", { hasText: "Free in the evenings" })).toBeVisible();
  });
});
