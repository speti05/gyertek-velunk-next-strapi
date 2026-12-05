import type { APIRequestContext, APIResponse } from "@playwright/test";
import { STRAPI_URL } from "./servers";

/**
 * Admin access to the e2e Strapi, for what the site itself cannot do: creating content
 * (global-setup.ts) and publishing a newsletter (tests/newsletter).
 */

/**
 * The admin account the seeding logs in with. The fixture databases hold no admin user, so
 * the first run registers it (/admin/register-admin only works while there is none) - in the
 * database copy of the run only, which scripts/run.mjs deletes afterwards.
 */
const SEED_ADMIN = {
  email: "e2e-admin@example.com",
  password: "E2eAdmin!Seed2026",
  firstname: "E2E",
  lastname: "Admin",
};

export async function ensureOk(response: APIResponse, what: string) {
  if (!response.ok()) throw new Error(`e2e Strapi admin - ${what} failed (${response.status()}): ${await response.text()}`);
}

async function adminToken(request: APIRequestContext): Promise<string> {
  const init = await request.get(`${STRAPI_URL}/admin/init`);
  await ensureOk(init, "/admin/init");
  const { data } = (await init.json()) as { data: { hasAdmin: boolean } };

  const response = data.hasAdmin
    ? await request.post(`${STRAPI_URL}/admin/login`, { data: { email: SEED_ADMIN.email, password: SEED_ADMIN.password } })
    : await request.post(`${STRAPI_URL}/admin/register-admin`, { data: SEED_ADMIN });
  await ensureOk(response, "admin login");
  return ((await response.json()) as { data: { token: string } }).data.token;
}

/** A full-access API token, so the entries can be written through the REST API. */
export async function apiToken(request: APIRequestContext): Promise<string> {
  const response = await request.post(`${STRAPI_URL}/admin/api-tokens`, {
    headers: { Authorization: `Bearer ${await adminToken(request)}` },
    data: { name: `e2e-seed-${Date.now()}`, description: "e2e tests", type: "full-access", lifespan: null },
  });
  await ensureOk(response, "API token");
  return ((await response.json()) as { data: { accessKey: string } }).data.accessKey;
}

