import type { Page } from "@playwright/test";
import { hu } from "./site";

/**
 * The reports (Strapi `articles`, shown under /beszamolok) and blog posts (`blogs`, under /blog)
 * the tests work with. data-no-content.db holds none, and the ones in data.db can change any
 * time, so global-setup.ts creates these through the Strapi API before the run - like the tours
 * of support/tours.ts.
 */
export type SeedSection = { heading: string; linkId: string; paragraph: string };

export type SeedArticle = {
  slug: string;
  title: string;
  description: string;
  author: string;
  /** Days from today - a report shows the dates of the tour it is about */
  startIn?: number;
  endIn?: number;
  /** Days from today - the date a blog post shows */
  displayedIn?: number;
  featured?: boolean;
  /** Each heading becomes an item of the table of contents at the top of the page */
  sections: SeedSection[];
  /** The English version, when it has one */
  en?: { slug: string; title: string };
};

/** A report with a table of contents. Its description holds a word its title does not. */
export const MAIN_REPORT: SeedArticle = {
  slug: "e2e-beszamolo-bukk",
  title: "E2E Beszámoló: őszi túra a Bükkben",
  description: "Két nap a Bükk-fennsíkon: vízesések, bükkösök és egy kis gombászás a Szalajka-völgyben.",
  author: "Teszt Elek",
  en: { slug: "e2e-report-bukk", title: "E2E Report: an autumn hike in the Bükk" },
  startIn: -40,
  endIn: -38,
  featured: true,
  sections: [
    {
      heading: "Indulás Szilvásváradról",
      linkId: "indulas",
      paragraph: "Reggel nyolckor indultunk a vasútállomásról, a kék jelzésen fel a fennsíkra.",
    },
    {
      heading: "A Szalajka-völgyben",
      linkId: "szalajka",
      paragraph: "Délután a Fátyol-vízesésnél pihentünk, a csapat fele ott is maradt egy kávéra.",
    },
  ],
};

/** The word only the description of MAIN_REPORT contains - searching it finds the report. */
export const MAIN_REPORT_DESCRIPTION_WORD = "gombászás";

/** A blog post with a table of contents. Its description holds a word its title does not. */
export const MAIN_BLOG_POST: SeedArticle = {
  slug: "e2e-blog-felszereles",
  title: "E2E Blog: mit vigyél egy hétvégi túrára?",
  description: "Hátizsák, réteges öltözet, elég víz - és a fejlámpa, amit mindig otthon felejtünk.",
  author: "Teszt Elek",
  en: { slug: "e2e-blog-gear", title: "E2E Blog: what to pack for a weekend hike" },
  displayedIn: -10,
  sections: [
    {
      heading: "A hátizsák",
      linkId: "hatizsak",
      paragraph: "Egy 30-40 literes zsák bőven elég egy hétvégére, ha okosan pakolsz.",
    },
    {
      heading: "Öltözet",
      linkId: "oltozet",
      paragraph: "Rétegesen öltözz: aláöltözet, pulóver és egy szél- és vízálló kabát.",
    },
  ],
};

/** The word only the description of MAIN_BLOG_POST contains. */
export const MAIN_BLOG_POST_DESCRIPTION_WORD = "fejlámpa";

/** The word every title of the paged entries starts with, and no other entry of the collection has. */
export const PAGED_WORD = "Lapozós";

/** Twelve entries sharing a word: searching for it gives a list of exactly two pages (9 + 3). */
function pagedEntries(kind: "beszámoló" | "blogbejegyzés", slugPrefix: string, dates: (i: number) => Partial<SeedArticle>) {
  return Array.from({ length: 12 }, (_, i): SeedArticle => {
    const nn = String(i + 1).padStart(2, "0");
    return {
      slug: `${slugPrefix}-${nn}`,
      title: `E2E ${PAGED_WORD} ${kind} ${nn}`,
      description: `Rövid ${kind} - a lista lapozásának tesztjéhez.`,
      author: "Teszt Elek",
      sections: [],
      ...dates(i),
    };
  });
}

export const PAGED_REPORTS = pagedEntries("beszámoló", "e2e-lapozos-beszamolo", (i) => ({
  startIn: -100 - i,
  endIn: -100 - i,
}));
export const PAGED_BLOG_POSTS = pagedEntries("blogbejegyzés", "e2e-lapozos-blog", (i) => ({ displayedIn: -100 - i }));

/** In the order they are created: the lists are sorted newest first, so the main entry comes first. */
export const SEED_REPORTS = [...PAGED_REPORTS, MAIN_REPORT];
export const SEED_BLOG_POSTS = [...PAGED_BLOG_POSTS, MAIN_BLOG_POST];

/** The public paths (Hungarian, unprefixed - see client/src/i18n/config.ts). */
export const REPORT_PATHS = {
  list: "/beszamolok",
  report: (slug: string) => `/beszamolok/${slug}`,
} as const;

export const BLOG_PATHS = {
  list: "/blog",
  post: (slug: string) => `/blog/${slug}`,
} as const;

/** The page of a report or a blog post (app/[locale]/reports/[slug], app/[locale]/blog/[slug]). */
export function articlePage(page: Page) {
  const hero = page.locator("section.hero");
  const toc = hero.getByRole("navigation", { name: hu.ARTICLE_TABLE_OF_CONTENTS_LABEL, exact: true });
  return {
    hero,
    title: hero.getByRole("heading", { level: 1 }),
    author: hero.locator(".hero__author"),
    date: hero.locator(".hero__published-at"),
    image: (title: string) => hero.getByRole("img", { name: title, exact: true }),
    toc,
    tocLink: (heading: string) => toc.getByRole("link", { name: heading, exact: true }),
    overview: page.locator(".article-overview"),
    description: page.locator(".article-overview__description"),
    /** The heading of a section, by the id its table of contents link points at */
    section: (linkId: string) => page.locator(`h3.article-headline#${linkId}`),
  };
}
