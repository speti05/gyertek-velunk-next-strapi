import { expect, test, type Page } from "@playwright/test";
import { isoDateIn } from "../../support/content-list";
import { docScreenshot, useCase } from "../../support/docs";
import { hu, openPage } from "../../support/site";
import { CLOSED_TOUR, OPEN_TOUR, TOUR_PATHS } from "../../support/tours";

// Docs: docs-site/src/content/docs/turak/turanaptar.mdx
// The tours are created by global-setup.ts - see support/tours.ts

/** The year and month (0-11) of an ISO date, read the way the calendar does (local time). */
const yearMonthOf = (iso: string) => {
  const date = new Date(`${iso}T00:00:00`);
  return { year: date.getFullYear(), month: date.getMonth() };
};

/** The calendar block of the home page (TourCalendar.tsx). */
function tourCalendar(page: Page) {
  const section = page.locator("section.tour-calendar");
  return {
    section,
    /** The calendar shows this month: its label names it */
    showing: (year: number, month: number) =>
      page.getByRole("region", { name: hu.CALENDAR_ARIA_LABEL(year, hu.CALENDAR_MONTH_NAMES[month]), exact: true }),
    monthPicker: section.locator("button.tour-calendar__title-button"),
    today: section.getByRole("button", { name: hu.CALENDAR_TODAY_LABEL, exact: true }),
    previous: section.getByRole("button", { name: hu.CALENDAR_PREV_MONTH_ARIA, exact: true }),
    next: section.getByRole("button", { name: hu.CALENDAR_NEXT_MONTH_ARIA, exact: true }),
    /** The bar of a tour across its days in the month grid */
    bar: (title: string) => section.locator("a.tour-calendar__event").filter({ hasText: title }),
    /** The list of the month's tours under the grid - shown on narrow screens instead of the side list */
    monthList: section.locator(".tour-calendar__month-list"),
    /** The "Közelgő túrák" side list - shown on wide screens */
    upcoming: section.locator(".tour-calendar__upcoming"),
    card: (scope: ReturnType<Page["locator"]>, title: string) => scope.locator("a.tour-calendar__tour").filter({ hasText: title }),
  };
}

test.describe("Túranaptár", () => {
  test.beforeEach(async ({ page }) => {
    await openPage(page, "/");
    await tourCalendar(page).section.scrollIntoViewIfNeeded();
  });

  test("Hónapok közti lapozás és egy túra megnyitása", useCase("UC-CAL-01"), async ({ page, isMobile }) => {
    const calendar = tourCalendar(page);
    const now = new Date();
    const current = { year: now.getFullYear(), month: now.getMonth() };

    // It opens on the current month
    await expect(calendar.showing(current.year, current.month)).toBeVisible();

    // Paging forward to the month the open tour starts in
    const target = yearMonthOf(isoDateIn(OPEN_TOUR.startIn));
    const steps = (target.year - current.year) * 12 + (target.month - current.month);
    for (let step = 0; step < steps; step++) await calendar.next.click();
    await expect(calendar.showing(target.year, target.month)).toBeVisible();

    // The tour is a bar across its days in the grid; on a narrow screen, where the bars shrink
    // to markers, the month's tours are listed under it as well
    await expect(calendar.bar(OPEN_TOUR.title)).toHaveCount(1);
    const tourLink = isMobile ? calendar.card(calendar.monthList, OPEN_TOUR.title) : calendar.bar(OPEN_TOUR.title);
    await expect(tourLink).toBeVisible();
    await docScreenshot(calendar.section, "UC-CAL-01-month");

    // A step back, then "Ma" returns to the current month
    await calendar.previous.click();
    const previous = new Date(target.year, target.month - 1, 1);
    await expect(calendar.showing(previous.getFullYear(), previous.getMonth())).toBeVisible();
    await calendar.today.click();
    await expect(calendar.showing(current.year, current.month)).toBeVisible();

    // The month picker jumps straight to a month
    await calendar.monthPicker.click();
    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    await docScreenshot(menu, "UC-CAL-01-picker");
    // The picker opens on the year shown; the target may be in the next one
    if (target.year > current.year) await menu.getByRole("menuitem", { name: String(current.year + 1), exact: true }).click();
    await menu.getByRole("menuitem", { name: hu.CALENDAR_MONTH_NAMES[target.month], exact: true }).click();
    await expect(calendar.showing(target.year, target.month)).toBeVisible();

    // The tour opens its page
    await tourLink.click();
    await expect(page).toHaveURL(new RegExp(`${TOUR_PATHS.tour(OPEN_TOUR.slug)}$`));
  });

  test("Közelgő túrák", useCase("UC-CAL-02"), async ({ page, isMobile }) => {
    const calendar = tourCalendar(page);
    // The soonest tour that has not ended yet comes first
    const soonest = CLOSED_TOUR;

    if (isMobile) {
      // A narrow screen has no side list: the tours of the month shown are listed under the grid
      const start = yearMonthOf(isoDateIn(soonest.startIn));
      const now = new Date();
      const steps = (start.year - now.getFullYear()) * 12 + (start.month - now.getMonth());
      for (let step = 0; step < steps; step++) await calendar.next.click();
      await expect(calendar.monthList).toContainText(hu.CALENDAR_MONTH_TOURS_TITLE(hu.CALENDAR_MONTH_NAMES[start.month]));
      const card = calendar.card(calendar.monthList, soonest.title);
      await expect(card).toBeVisible();
      await expect(card).toContainText(hu.CALENDAR_DAY_COUNT(soonest.endIn - soonest.startIn + 1));
      await expect(calendar.upcoming).toBeHidden();
      return;
    }

    await expect(calendar.upcoming).toBeVisible();
    await expect(calendar.upcoming).toContainText(hu.CALENDAR_UPCOMING_TITLE);
    const cards = calendar.upcoming.locator("a.tour-calendar__tour");
    // At most three, the soonest first - with its length and difficulty
    await expect(cards).toHaveCount(3);
    await expect(cards.first()).toContainText(soonest.title);
    await expect(cards.first()).toContainText(hu.CALENDAR_DAY_COUNT(soonest.endIn - soonest.startIn + 1));
    await expect(cards.first()).toContainText(`${soonest.difficulty}/10`);
    await docScreenshot(calendar.upcoming, "UC-CAL-02-upcoming");

    await cards.first().click();
    await expect(page).toHaveURL(new RegExp(`${TOUR_PATHS.tour(soonest.slug)}$`));
  });
});
