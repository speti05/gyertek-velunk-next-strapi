import { expect, test } from "@playwright/test";
import { docScreenshot, useCase } from "../../support/docs";
import { hu, waitForRecaptcha } from "../../support/site";

// Docs: docs-site/src/content/docs/oldal/tartalmi-oldalak.mdx

/**
 * The content pages (app/[locale]/[slug]) the site links to. The legal ones are linked from the
 * code (TERMS_LINK & co. in i18n/texts-client.ts); "Rólunk" sits in the menu and
 * "Hibabejelentés" in the footer - both are content, so their slug is only written here.
 */
const CONTENT_PAGES = [
  { path: hu.TERMS_LINK, screenshot: "UC-PAGE-01-terms" },
  { path: hu.PRIVACY_LINK },
  { path: hu.TRAVEL_CONTRACT_LINK },
  { path: "/rolunk", screenshot: "UC-PAGE-01-about" },
  { path: "/hibabejelentes" },
];

test.describe("Tartalmi oldalak", () => {
  for (const { path, screenshot } of CONTENT_PAGES) {
    test(`${path} megnyílik`, useCase("UC-PAGE-01"), async ({ page }) => {
      const response = await page.goto(path, { waitUntil: "domcontentloaded" });
      expect(response?.status()).toBe(200);
      await waitForRecaptcha(page);

      // The title of the page over the headline background...
      // (the visible one - while streaming, Next briefly holds the page twice, see navigation.spec.ts)
      const title = page.locator("h1.content-list-headline__title").filter({ visible: true });
      await expect(title).toBeVisible();
      await expect(title).not.toHaveText("");
      await expect(page.getByText(hu.PAGE_NOT_FOUND_LABEL, { exact: true })).toHaveCount(0);

      // ...and its content under it (the blocks that follow the title, up to the footer):
      // more than a line of text
      const contentLength = () =>
        page.locator("section.content-list-headline").filter({ visible: true }).evaluate((headline) => {
          let text = "";
          for (let next = headline.nextElementSibling; next && next.tagName !== "FOOTER"; next = next.nextElementSibling) {
            text += ` ${(next as HTMLElement).innerText}`;
          }
          return text.replace(/\s+/g, " ").trim().length;
        });
      await expect.poll(contentLength).toBeGreaterThan(200);

      if (screenshot) await docScreenshot(page, screenshot);
    });
  }
});
