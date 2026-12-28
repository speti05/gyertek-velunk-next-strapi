import { expect, test } from "@playwright/test";
import { formatDate } from "@client/utils/format-date";
import { formatPrice } from "@client/utils/format-price";
import { expectImageLoaded, expectListTopInView, expectPagerEdge } from "../../support/content-list";
import { docScreenshot, useCase } from "../../support/docs";
import { hu, openPage } from "../../support/site";
import {
  dismissListNotice,
  isoDateIn,
  OPEN_TOUR,
  OPEN_TOUR_DESCRIPTION_WORD,
  PAGED_TOURS,
  PAGED_TOURS_WORD,
  pageIndicatorText,
  searchTours,
  TOUR_PATHS,
  TOURS_PAGE_SIZE,
  tourList,
  tourPage,
} from "../../support/tours";

// Docs: docs-site/src/content/docs/turak/turak-bongeszese.mdx
// The tours are created by global-setup.ts - see support/tours.ts

/** A price the way the site prints it: "45.000 Ft" (Price.tsx, with a non-breaking space). */
const price = (amount: string) => `${formatPrice(amount, "hu")} ${hu.CURRENCY}`;

test.describe("Túrák böngészése", () => {
  test.beforeEach(async ({ page }) => {
    // /turaink has no page of its own: the tour list is a block of the home page
    await openPage(page, TOUR_PATHS.list);
    await expect(page).toHaveURL(/\/(\?.*)?$/);
    await dismissListNotice(page);
  });

  test("A túrák listája és egy túra adatlapja", useCase("UC-TOUR-01"), async ({ page }) => {
    const list = tourList(page);

    // The title of the list sits on the default background of the global settings - the one
    // global-setup.ts generated, as the fixture's own file is not in the repo
    await expect(page.locator(".content-list-headline").first()).toHaveAttribute("style", /e2e_seed_fejlec_hatter/);

    // A page of the list holds at most nine tours, the newest first
    await expect(list.cards).toHaveCount(TOURS_PAGE_SIZE);
    const card = list.card(OPEN_TOUR.title);
    await expect(list.cards.first()).toContainText(OPEN_TOUR.title);

    // The card shows the difficulty, the price per person and the start date
    await expect(card).toContainText(`${hu.DIFFICULTY_LABEL}: ${OPEN_TOUR.difficulty}/10`);
    await expect(card).toContainText(`${price(OPEN_TOUR.price)} / ${hu.CARD_PERSON}`);
    await expect(card).toContainText(formatDate(isoDateIn(OPEN_TOUR.startIn), "hu"));
    // ...and the image of the tour
    await expectImageLoaded(card.getByRole("img", { name: OPEN_TOUR.title }));
    await list.section.scrollIntoViewIfNeeded();
    await docScreenshot(list.section, "UC-TOUR-01-list");

    // The card opens the page of the tour
    await card.click();
    await expect(page).toHaveURL(new RegExp(`${TOUR_PATHS.tour(OPEN_TOUR.slug)}$`));
    const tour = tourPage(page);
    await expect(tour.title).toHaveText(OPEN_TOUR.title);
    await expect(tour.description).toHaveText(OPEN_TOUR.description);
    await expect(tour.difficulty).toHaveText(`${hu.DIFFICULTY_LABEL}: ${OPEN_TOUR.difficulty}/10`);
    await expect(tour.startDate).toHaveText(formatDate(isoDateIn(OPEN_TOUR.startIn), "hu"));
    await expect(tour.endDate).toHaveText(formatDate(isoDateIn(OPEN_TOUR.endIn), "hu"));
    await expect(tour.registrationDeadline).toHaveText(formatDate(isoDateIn(OPEN_TOUR.registrationDeadlineIn), "hu"));
    await expect(tour.price).toHaveText(price(OPEN_TOUR.price));
    await expectImageLoaded(tour.section.getByRole("img", { name: OPEN_TOUR.title }));
    await docScreenshot(tour.section, "UC-TOUR-01-tour");
  });

  test("Keresés a túrák között", useCase("UC-TOUR-02"), async ({ page }) => {
    const list = tourList(page);

    // A word of the title, in any letter case
    await searchTours(page, "bakonyban");
    await expect(list.cards).toHaveCount(1);
    await expect(list.card(OPEN_TOUR.title)).toBeVisible();

    // A word that only the description holds finds the tour as well
    await searchTours(page, OPEN_TOUR_DESCRIPTION_WORD);
    await expect(list.cards).toHaveCount(1);
    await expect(list.card(OPEN_TOUR.title)).toBeVisible();
    await docScreenshot(list.section, "UC-TOUR-02-found");

    // The search is part of the address, so a reloaded (or shared) page shows the same result
    await page.reload({ waitUntil: "domcontentloaded" });
    await dismissListNotice(page);
    await expect(list.search).toHaveValue(OPEN_TOUR_DESCRIPTION_WORD);
    await expect(list.cards).toHaveCount(1);

    // No match
    await searchTours(page, "nincsilyentura");
    await expect(list.cards).toHaveCount(0);
    await expect(list.emptyTitle).toBeVisible();
    await expect(list.section.getByText(hu.CONTENT_LIST_EMPTY_DESCRIPTION, { exact: true })).toBeVisible();
    await docScreenshot(list.section, "UC-TOUR-02-no-match");

    // Clearing the box brings the whole list back
    await searchTours(page, "");
    await expect(list.cards).toHaveCount(TOURS_PAGE_SIZE);
  });

  test("Lapozás a túralistában", useCase("UC-TOUR-03"), async ({ page }) => {
    const list = tourList(page);
    const pages = Math.ceil(PAGED_TOURS.length / TOURS_PAGE_SIZE);

    // Twelve tours match: nine on the first page, the rest on the second
    await searchTours(page, PAGED_TOURS_WORD);
    await expect(list.pageIndicator).toHaveText(pageIndicatorText(1, pages));
    await expect(list.cards).toHaveCount(TOURS_PAGE_SIZE);
    await docScreenshot(list.pagination, "UC-TOUR-03-pager");
    // There is no page before the first one
    await expectPagerEdge(page, "events", "first");

    await list.nextPage.click();
    await expect(list.pageIndicator).toHaveText(pageIndicatorText(2, pages));
    await expect(list.cards).toHaveCount(PAGED_TOURS.length - TOURS_PAGE_SIZE);
    // The new page starts at the top of the list, not down by the pager
    await expectListTopInView(page, "events");
    // Newest first: the first one created is on the last page
    await expect(list.card(PAGED_TOURS[0].title)).toBeVisible();
    await expect.poll(() => new URL(page.url()).searchParams.get("eventsPage")).toBe("2");
    // ...and none after the last one
    await expectPagerEdge(page, "events", "last");

    await list.previousPage.click();
    await expect(list.pageIndicator).toHaveText(pageIndicatorText(1, pages));
    await expectListTopInView(page, "events");
    await expect(list.card(PAGED_TOURS.at(-1)!.title)).toBeVisible();

    // A new search starts from the first page again
    await list.nextPage.click();
    await expect(list.pageIndicator).toHaveText(pageIndicatorText(2, pages));
    await searchTours(page, `${PAGED_TOURS_WORD} túra`);
    await expect(list.pageIndicator).toHaveText(pageIndicatorText(1, pages));

    // A list that fits on one page has no pager
    await searchTours(page, OPEN_TOUR.title);
    await expect(list.cards).toHaveCount(1);
    await expect(list.pagination).toHaveCount(0);
  });
});
