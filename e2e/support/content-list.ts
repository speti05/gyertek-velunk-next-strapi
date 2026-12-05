import { expect, type Locator, type Page } from "@playwright/test";
import { hu } from "./site";

/**
 * The searchable card lists (ContentList.tsx) - the tours on the home page, the reports on
 * /beszamolok and the blog posts on /blog all work the same way, so the tests share these.
 */
export type Collection = "events" | "articles" | "blogs";

/** The cards a page of the list shows (the page size of the main list blocks in both fixtures). */
export const LIST_PAGE_SIZE = 9;

/** An ISO date (YYYY-MM-DD) `days` from today. */
export function isoDateIn(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * The searchable list of a collection. ContentList.tsx marks each list with data-collection;
 * a page may hold a second, featured list of the same collection, but that one has no search box.
 */
export function contentList(page: Page, collection: Collection) {
  const section = page
    .locator(`section.content-items[data-collection="${collection}"]`)
    .filter({ has: page.locator(".search") })
    .first();
  const pagination = section.getByRole("navigation", { name: hu.PAGINATION_NAV_ARIA, exact: true });
  return {
    section,
    search: section.locator(".search input"),
    cards: section.locator("a.content-items__card"),
    card: (title: string) =>
      section.locator("a.content-items__card").filter({ has: page.getByRole("heading", { name: title, exact: true }) }),
    emptyTitle: section.getByText(hu.CONTENT_LIST_EMPTY_TITLE, { exact: true }),
    emptyDescription: section.getByText(hu.CONTENT_LIST_EMPTY_DESCRIPTION, { exact: true }),
    previousPage: pagination.getByRole("button", { name: hu.PAGINATION_PREVIOUS_ARIA, exact: true }),
    nextPage: pagination.getByRole("button", { name: hu.PAGINATION_NEXT_ARIA, exact: true }),
    pagination,
    pageIndicator: pagination.locator(".page-number"),
    notice: section.locator(".empty-reason-overlay"),
    noticeClose: section
      .locator(".empty-reason-overlay")
      .getByRole("button", { name: hu.EMPTY_REASON_CLOSE_LABEL, exact: true }),
  };
}

/** The text of the pager: "Oldal 1 / 2". */
export const pageIndicatorText = (page: number, pageCount: number) =>
  `${hu.PAGINATION_PAGE_LABEL} ${page} / ${pageCount}`;

/** The page of the list the address points at (`?eventsPage=2`) - "1" when it holds none. */
export const listPageParam = (page: Page, collection: Collection) =>
  new URL(page.url()).searchParams.get(`${collection}Page`) ?? "1";

/**
 * Closes the notice the editors can lay over a list (EmptyReasonOverlay.tsx, e.g. "Egyelőre nincsenek
 * meghirdetett túráink") - it covers the search box and the cards. A no-op when it is turned off.
 */
export async function dismissListNotice(page: Page, collection: Collection) {
  const list = contentList(page, collection);
  // The list (and the notice with it) is only there once the page has rendered the block
  await expect(list.search).toBeVisible();
  if ((await list.notice.count()) === 0) return;
  await list.noticeClose.click();
  await expect(list.notice).toHaveCount(0);
}

/** Types into the search box and waits for the list to follow (Search.tsx debounces 300 ms). */
export async function searchList(page: Page, collection: Collection, term: string) {
  await contentList(page, collection).search.fill(term);
  await expect.poll(() => new URL(page.url()).searchParams.get(`${collection}Query`) ?? "").toBe(term);
}

/** The image has arrived and is not broken (a broken one has no natural size). */
export async function expectImageLoaded(image: Locator) {
  await expect(image).toBeVisible();
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => (img.complete ? img.naturalWidth : 0)))
    .toBeGreaterThan(0);
}

/**
 * The arrow of the pager that points past the edge of the list (back on the first page, forward on
 * the last one) is greyed out, and the other one leads on.
 */
export async function expectPagerEdge(page: Page, collection: Collection, edge: "first" | "last") {
  const list = contentList(page, collection);
  const [blocked, open] = edge === "first" ? [list.previousPage, list.nextPage] : [list.nextPage, list.previousPage];
  await expect(blocked).toBeDisabled();
  await expect(open).toBeEnabled();
}

/**
 * After a page turn the top of the list is back in view, right under the fixed header
 * (PaginationComponent.tsx) - or the page is at its very top, when the list starts that high up.
 */
export async function expectListTopInView(page: Page, collection: Collection) {
  const { section } = contentList(page, collection);
  await expect
    .poll(
      () =>
        section.evaluate((list) => {
          const headerBottom = document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0;
          const top = list.getBoundingClientRect().top;
          const underHeader = top >= headerBottom - 1;
          const closeToIt = window.scrollY === 0 || top <= headerBottom + 40;
          return underHeader && closeToIt;
        }),
      { message: "the top of the list is right under the header" },
    )
    .toBe(true);
}
