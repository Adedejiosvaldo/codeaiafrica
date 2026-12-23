import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { request, type APIRequestContext } from "@playwright/test";

export const ADMIN = { email: "admin@e2e.test", password: "e2e-password-123" };
export const SESSION = join(tmpdir(), "akada-e2e-admin.json");

/** The admin's API session. It's signed in once and shared, because the app limits sign-ins to 10 in 15 minutes. */
export async function adminApi(): Promise<APIRequestContext> {
  const baseURL = "http://127.0.0.1:8100";
  if (existsSync(SESSION)) {
    const saved = await request.newContext({ baseURL, storageState: SESSION });
    if ((await saved.get("/api/admin/me")).ok()) return saved;
  }
  const api = await request.newContext({ baseURL });
  await api.post("/api/admin/login", { data: ADMIN });
  await api.storageState({ path: SESSION });
  return api;
}
