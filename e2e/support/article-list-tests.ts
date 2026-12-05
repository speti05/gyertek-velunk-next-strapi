import { expect, test } from "@playwright/test";
import { formatDate } from "@client/utils/format-date";
import { articlePage, PAGED_WORD, type SeedArticle } from "./articles";
import {
  contentList,
  dismissListNotice,
  expectImageLoaded,
  expectListTopInView,
  expectPagerEdge,
  LIST_PAGE_SIZE,
  listPageParam,
  pageIndicatorText,
  searchList,
  type Collection,
} from "./content-list";
import { docScreenshot, useCase } from "./docs";
import { hu, openPage } from "./site";

/**
 * The list of the reports (/beszamolok) and the one of the blog posts (/blog) work the same
 * way, so both spec files define their tests with this, each with its own entries
 * (support/articles.ts, created by global-setup.ts) and its own use case IDs.
 */
export type ArticleListConfig = {
  title: string;
  collection: Collection;
  listPath: string;
  entryPath: (slug: string) => string;
  /** The entry with a table of contents, first on the list (the newest) */
  main: SeedArticle;
  /** A word only the description of `main` holds */
  descriptionWord: string;
  /** A word of the title of `main`, in a different letter case */
  titleWord: string;
  paged: SeedArticle[];
  /** The date the card shows - the same text as the one on the page, but for the range of a report */
  cardDate: (entry: SeedArticle) => string;
  /** The date (range) under the title on the page */
  pageDate: (entry: SeedArticle) => string;
  /** Use case IDs, and the prefix of the screenshot names */
  useCases: { list: `UC-${string}`; search: `UC-${string}`; pagination: `UC-${string}` };
};

export function describeArticleList(config: ArticleListConfig) {
  const { collection, main, paged, useCases } = config;

  test.describe(config.title, () => {
    test.beforeEach(async ({ page }) => {
      await openPage(page, config.listPath);
      await dismissListNotice(page, collection);
    });

    test("A lista és egy bejegyzés oldala", useCase(useCases.list), async ({ page }) => {
      const list = contentList(page, collection);

      // A page of the list holds at most nine entries, the newest first
      await expect(list.cards).toHaveCount(LIST_PAGE_SIZE);
      await expect(list.cards.first()).toContainText(main.title);
      const card = list.card(main.title);
      await expect(card).toContainText(config.cardDate(main));
      await expect(card).toContainText(main.description);
      await expectImageLoaded(card.getByRole("img", { name: main.title }));
      await docScreenshot(list.section, `${useCases.list}-list`);

      // The card opens the page of the entry
      await card.click();
      await expect(page).toHaveURL(new RegExp(`${config.entryPath(main.slug)}$`));
      const entry = articlePage(page);
      await expect(entry.title).toHaveText(main.title);
      await expect(entry.author).toHaveText(main.author);
      await expect(entry.date).toHaveText(config.pageDate(main));
      await expectImageLoaded(entry.image(main.title));
      await expect(entry.description).toHaveText(main.description);

      // The headings of the text make up the table of contents
      await expect(entry.toc.getByRole("link")).toHaveText(main.sections.map((section) => section.heading));
      await docScreenshot(entry.hero, `${useCases.list}-page`);

      // ...and each item jumps to its heading
      const last = main.sections.at(-1)!;
      await entry.tocLink(last.heading).click();
      await expect(page).toHaveURL(new RegExp(`#${last.linkId}$`));
      await expect(entry.section(last.linkId)).toHaveText(last.heading);
      await expect(entry.section(last.linkId)).toBeInViewport();
      await expect(page.getByText(last.paragraph, { exact: true })).toBeVisible();
    });

    test("Keresés", useCase(useCases.search), async ({ page }) => {
      const list = contentList(page, collection);

      // A word of the title, in any letter case
      await searchList(page, collection, config.titleWord);
      await expect(list.cards).toHaveCount(1);
      await expect(list.card(main.title)).toBeVisible();

      // A word that only the description holds finds the entry as well
      await searchList(page, collection, config.descriptionWord);
      await expect(list.cards).toHaveCount(1);
      await expect(list.card(main.title)).toBeVisible();
      await docScreenshot(list.section, `${useCases.search}-found`);

      // The search is part of the address, so a reloaded (or shared) page shows the same result
      await page.reload({ waitUntil: "domcontentloaded" });
      await expect(list.search).toHaveValue(config.descriptionWord);
      await expect(list.cards).toHaveCount(1);

      // No match
      await searchList(page, collection, "nincsilyenbejegyzes");
      await expect(list.cards).toHaveCount(0);
      await expect(list.emptyTitle).toBeVisible();
      await expect(list.emptyDescription).toBeVisible();
      await docScreenshot(list.section, `${useCases.search}-no-match`);

      // Clearing the box brings the whole list back
      await searchList(page, collection, "");
      await expect(list.cards).toHaveCount(LIST_PAGE_SIZE);
    });

    test("Lapozás", useCase(useCases.pagination), async ({ page }) => {
      const list = contentList(page, collection);
      const pages = Math.ceil(paged.length / LIST_PAGE_SIZE);

      // Twelve entries match: nine on the first page, the rest on the second
      await searchList(page, collection, PAGED_WORD);
      await expect(list.pageIndicator).toHaveText(pageIndicatorText(1, pages));
      await expect(list.cards).toHaveCount(LIST_PAGE_SIZE);
      await docScreenshot(list.pagination, `${useCases.pagination}-pager`);
      // There is no page before the first one
      await expectPagerEdge(page, collection, "first");

      await list.nextPage.click();
      await expect(list.pageIndicator).toHaveText(pageIndicatorText(2, pages));
      await expect(list.cards).toHaveCount(paged.length - LIST_PAGE_SIZE);
      // The new page starts at the top of the list, not down by the pager
      await expectListTopInView(page, collection);
      // Newest first: the first one created is on the last page
      await expect(list.card(paged[0].title)).toBeVisible();
      await expect.poll(() => listPageParam(page, collection)).toBe("2");
      // ...and none after the last one
      await expectPagerEdge(page, collection, "last");

      await list.previousPage.click();
      await expect(list.pageIndicator).toHaveText(pageIndicatorText(1, pages));
      await expectListTopInView(page, collection);
      await expect(list.card(paged.at(-1)!.title)).toBeVisible();

      // A new search starts from the first page again
      await list.nextPage.click();
      await expect(list.pageIndicator).toHaveText(pageIndicatorText(2, pages));
      await searchList(page, collection, PAGED_WORD.toLowerCase());
      await expect(list.pageIndicator).toHaveText(pageIndicatorText(1, pages));

      // A list that fits on one page has no pager
      await searchList(page, collection, main.title);
      await expect(list.cards).toHaveCount(1);
      await expect(list.pagination).toHaveCount(0);
    });
  });
}

/** A date the way the site prints it. */
export const huDate = (iso: string) => formatDate(iso, "hu");
