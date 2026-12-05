import { expect, test, type Page } from "@playwright/test";
import { MAIN_REPORT, REPORT_PATHS } from "../../support/articles";
import { docScreenshot, useCase } from "../../support/docs";
import { hu, openPage } from "../../support/site";
import { OPEN_TOUR, TOUR_PATHS } from "../../support/tours";

// Docs: docs-site/src/content/docs/oldal/navigacio.mdx
// The menu items are content (the header of the Strapi global settings), so the test walks
// whatever the menu holds instead of naming them.

/** The header (Header.tsx). Below 1250px the menu folds into a panel behind the hamburger button. */
function siteHeader(page: Page) {
  const header = page.locator("header.site-header");
  return {
    header,
    hamburger: header.getByRole("button", { name: hu.HEADER_MENU_TOGGLE_LABEL, exact: true }),
    nav: header.getByRole("navigation", { name: hu.HEADER_NAV_LABEL, exact: true }),
  };
}

/** Opens the menu panel on a narrow screen; on a wide one the menu is always there. */
async function openMenu(page: Page, isMobile: boolean) {
  const { hamburger, nav } = siteHeader(page);
  if (isMobile) {
    await hamburger.click();
    await expect(hamburger).toHaveAttribute("aria-expanded", "true");
  } else {
    await expect(hamburger).toBeHidden();
  }
  await expect(nav).toBeVisible();
}

/**
 * The searchable list's featured sibling: the same kind of cards, no search box (ContentList.tsx).
 * Only the visible one: while the dev server streams the page, Next parks the incoming part
 * in a hidden container before it swaps it in, so for a moment the list is there twice.
 */
const featuredList = (page: Page, collection: "events" | "articles") =>
  page
    .locator(`section.content-items[data-collection="${collection}"]`)
    .filter({ hasNot: page.locator(".search") })
    .filter({ visible: true });

test.describe("Főoldal és navigáció", () => {
  test("A főmenü", useCase("UC-NAV-01"), async ({ page, isMobile }) => {
    await openPage(page, "/");
    const { header, hamburger, nav } = siteHeader(page);
    await openMenu(page, isMobile);
    await docScreenshot(header, "UC-NAV-01-menu");

    const items = await nav.getByRole("link").evaluateAll((links) =>
      links.map((link) => ({ text: link.textContent?.trim() ?? "", href: link.getAttribute("href") ?? "" }))
    );
    expect(items.length).toBeGreaterThan(0);

    for (const item of items) {
      await test.step(item.text, async () => {
        await openPage(page, "/");
        await openMenu(page, isMobile);
        await nav.getByRole("link", { name: item.text, exact: true }).click();

        // The link leads to its page (or a section of one), which is a real page...
        const target = new URL(item.href, page.url());
        await expect.poll(() => new URL(page.url()).pathname).toBe(target.pathname);
        await expect(page.getByText(hu.PAGE_NOT_FOUND_LABEL, { exact: true })).toHaveCount(0);
        if (target.hash) await expect(page.locator(target.hash)).toBeInViewport();

        // ...the menu marks it as the current one, and on a phone it closes again
        await expect(nav.getByRole("link", { name: item.text, exact: true })).toHaveAttribute("aria-current", "page");
        if (isMobile) await expect(hamburger).toHaveAttribute("aria-expanded", "false");
      });
    }
  });

  test("Kiemelt beszámolók és túrák", useCase("UC-NAV-02"), async ({ page }) => {
    // The home page shows the newest featured reports...
    await openPage(page, "/");
    const reports = featuredList(page, "articles");
    const report = reports.locator("a.content-items__card").filter({ hasText: MAIN_REPORT.title });
    await expect(report).toBeVisible();
    await report.scrollIntoViewIfNeeded();
    await docScreenshot(reports, "UC-NAV-02-featured-reports");
    await report.click();
    await expect(page).toHaveURL(new RegExp(`${REPORT_PATHS.report(MAIN_REPORT.slug)}$`));

    // ...and the reports page the featured tours
    await openPage(page, REPORT_PATHS.list);
    const tours = featuredList(page, "events");
    const tour = tours.locator("a.content-items__card").filter({ hasText: OPEN_TOUR.title });
    await expect(tour).toBeVisible();
    await tour.scrollIntoViewIfNeeded();
    await docScreenshot(tours, "UC-NAV-02-featured-tours");
    await tour.click();
    await expect(page).toHaveURL(new RegExp(`${TOUR_PATHS.tour(OPEN_TOUR.slug)}$`));
  });

  test("Nem létező oldal", useCase("UC-NAV-03"), async ({ page }) => {
    for (const path of ["/nincs-ilyen-oldal-e2e", TOUR_PATHS.tour("nincs-ilyen-tura-e2e")]) {
      // Not the status: app/[locale]/loading.tsx starts streaming the answer before the page
      // finds out there is nothing to show, so it goes out as a 200 - only the content tells
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("heading", { name: hu.PAGE_NOT_FOUND_LABEL, exact: true })).toBeVisible();
      await expect(page.getByText(hu.NOT_FOUND_LABEL, { exact: true })).toBeVisible();
    }
    await docScreenshot(page.locator(".error-page"), "UC-NAV-03-not-found");

    // The way out leads home
    await page.locator(".error-page").getByRole("link", { name: hu.GO_HOME_LABEL, exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});
