import { expect, test, type APIRequestContext } from "@playwright/test";
import { getStrapiTexts } from "@server/i18n/get-strapi-texts";
import { docScreenshot, useCase } from "../../support/docs";
import { waitForMail } from "../../support/outbox";
import { STRAPI_URL } from "../../support/servers";
import { uniqueEmail } from "../../support/site";
import { apiToken, ensureOk } from "../../support/strapi-admin";

// Docs: docs-site/src/content/docs/hirlevel/leiratkozas.mdx

/** The e-mail texts the server sends - assertions read from here, never from literals. */
const mailTexts = getStrapiTexts("hu");

/** Subscribes the address the way the newsletter block does (subscribeService in client/src/data/services.ts). */
const subscribe = (request: APIRequestContext, email: string) =>
  request.post(`${STRAPI_URL}/api/newsletter-signups`, { data: { data: { email } } });

/**
 * Publishes a newsletter, which sends it to every subscriber right away (the newsletter
 * lifecycle in server/src/index.ts) - as the editors do in the Strapi admin.
 */
async function publishNewsletter(request: APIRequestContext, subject: string) {
  const response = await request.post(`${STRAPI_URL}/api/newsletters`, {
    headers: { Authorization: `Bearer ${await apiToken(request)}` },
    params: { status: "published" },
    data: {
      data: {
        subject,
        blocks: [{ __component: "blocks.paragraph", content: "Új túráink indulnak a hegyekbe - tarts velünk!" }],
      },
    },
  });
  await ensureOk(response, "publishing a newsletter");
}

test.describe("Hírlevél leiratkozás", () => {
  test("Leiratkozás a hírlevélben kapott linkkel", useCase("UC-NEWS-04"), async ({ page, request }) => {
    const email = uniqueEmail("leiratkozas");
    const subject = `E2E hírlevél ${Date.now().toString(36)}`;
    await ensureOk(await subscribe(request, email), "subscribing");
    await publishNewsletter(request, subject);

    // Every newsletter ends with the unsubscribe link of its recipient
    const mail = await waitForMail((sent) => sent.to.includes(email) && sent.subject === subject);
    const mailPage = await page.context().newPage();
    await mailPage.setContent(mail.html, { waitUntil: "load" });
    const link = mailPage.getByRole("link", { name: mailTexts.NEWSLETTER_UNSUBSCRIBE_LINK_LABEL, exact: true });
    await expect(mailPage.getByText(mailTexts.NEWSLETTER_UNSUBSCRIBE_QUESTION)).toBeVisible();
    await link.scrollIntoViewIfNeeded();
    await docScreenshot(mailPage.locator("body"), "UC-NEWS-04-email");
    const unsubscribeUrl = (await link.getAttribute("href"))!;
    await mailPage.close();

    await page.goto(unsubscribeUrl);
    await expect(page.getByRole("heading", { name: mailTexts.UNSUBSCRIBE_SUCCESS_TITLE })).toBeVisible();
    await expect(page.getByText(mailTexts.UNSUBSCRIBE_SUCCESS_MESSAGE)).toBeVisible();
    await docScreenshot(page, "UC-NEWS-04-success");

    // The address is off the list: it can subscribe again (a subscribed one is turned away)
    const again = await subscribe(request, email);
    expect(again.ok(), await again.text()).toBe(true);
  });

  test("Hibás leiratkozási link", useCase("UC-NEWS-04"), async ({ page, request }) => {
    const email = uniqueEmail("leiratkozas-hibas");
    await ensureOk(await subscribe(request, email), "subscribing");

    // A link whose token does not belong to the address
    const forged = `${STRAPI_URL}/api/newsletter-signups/unsubscribe?email=${encodeURIComponent(email)}&token=${"0".repeat(64)}`;
    const response = await page.goto(forged);
    expect(response?.status()).toBe(400);
    await expect(page.getByRole("heading", { name: mailTexts.UNSUBSCRIBE_ERROR_TITLE })).toBeVisible();
    await expect(page.getByText(mailTexts.UNSUBSCRIBE_INVALID_LINK)).toBeVisible();
    await docScreenshot(page, "UC-NEWS-04-invalid");

    // The subscription stays: the same address is turned away when it subscribes again
    const again = await subscribe(request, email);
    expect(again.ok()).toBe(false);
  });
});
