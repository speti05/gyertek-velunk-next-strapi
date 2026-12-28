import { createRequire } from "node:module";
import path from "node:path";
import { request as playwrightRequest, type APIRequestContext } from "@playwright/test";
import { SEED_BLOG_POSTS, SEED_REPORTS, type SeedArticle } from "./support/articles";
import { isoDateIn } from "./support/content-list";
import { removeLeftoverSeedImages, SEED_IMAGE_PREFIX, seedImage } from "./support/seed-images";
import { STRAPI_URL } from "./support/servers";
import { apiToken, ensureOk } from "./support/strapi-admin";
import { SEED_TOURS, type SeedTour } from "./support/tours";

/**
 * Uploads a generated image (support/seed-images.ts) and returns its media library id - with
 * the title on it and as its alternative text, or a plain landscape when there is none.
 */
async function uploadImage(request: APIRequestContext, token: string, slug: string, title: string | null, index: number) {
  const response = await request.post(`${STRAPI_URL}/api/upload`, {
    headers: { Authorization: `Bearer ${token}` },
    multipart: {
      files: { name: `${SEED_IMAGE_PREFIX}${slug}.jpg`, mimeType: "image/jpeg", buffer: await seedImage(title, index) },
      fileInfo: JSON.stringify({ alternativeText: title ?? "" }),
    },
  });
  await ensureOk(response, `uploading the image of ${slug}`);
  return ((await response.json()) as { id: number }[])[0].id;
}

const tourData = (tour: SeedTour) => ({
  description: tour.description,
  price: tour.price,
  difficulty: tour.difficulty,
  startDate: isoDateIn(tour.startIn),
  endDate: isoDateIn(tour.endIn),
  registrationDeadline: isoDateIn(tour.registrationDeadlineIn),
  featured: tour.featured ?? false,
});

/** The sections become heading + paragraph blocks; the headings make up the table of contents. */
const sectionBlocks = (article: SeedArticle) =>
  article.sections.flatMap(({ heading, linkId, paragraph }) => [
    { __component: "blocks.heading", heading, linkId },
    { __component: "blocks.paragraph", content: paragraph },
  ]);

const reportData = (report: SeedArticle) => ({
  description: report.description,
  author: report.author,
  startDate: report.startIn === undefined ? null : isoDateIn(report.startIn),
  endDate: report.endIn === undefined ? null : isoDateIn(report.endIn),
  featured: report.featured ?? false,
  blocks: sectionBlocks(report),
});

const blogPostData = (post: SeedArticle) => ({
  description: post.description,
  author: post.author,
  displayedDate: post.displayedIn === undefined ? null : isoDateIn(post.displayedIn),
  blocks: sectionBlocks(post),
});

/** What is created, per REST endpoint, in the order listed. */
const SEEDS: { endpoint: string; entries: { slug: string; title: string; en?: SeedTour["en"]; data: Record<string, unknown> }[] }[] = [
  { endpoint: "events", entries: SEED_TOURS.map((tour) => ({ ...tour, data: tourData(tour) })) },
  { endpoint: "articles", entries: SEED_REPORTS.map((report) => ({ ...report, data: reportData(report) })) },
  { endpoint: "blogs", entries: SEED_BLOG_POSTS.map((post) => ({ ...post, data: blogPostData(post) })) },
];

const SERVER_DIR = path.resolve(__dirname, "../server");

/**
 * The database copy the e2e Strapi runs on - E2E_DB_FILE of scripts/e2e-db.mjs, which this file
 * cannot import (Playwright loads it as CommonJS).
 */
const E2E_DB_FILE = path.join(SERVER_DIR, ".tmp/e2e/data.db");

/**
 * Points a media field at `fileIds` (in that order) in the database copy, for every row of `table` - every
 * locale and both the draft and the published version. Used for the images of the fixture
 * that live in server/public/uploads: that folder is not committed, so in CI, where the docs are
 * built, they would be missing. The owners below are edited as a whole by Strapi (a single
 * type, components in a dynamic zone), which the REST API could only rewrite - and publish -
 * entirely, so the media link is set right in the database.
 */
function linkMedia(fileIds: number[], table: string, relatedType: string, field: string) {
  const Database = createRequire(path.join(SERVER_DIR, "package.json"))("better-sqlite3");
  const db = new Database(E2E_DB_FILE, { timeout: 10_000 });
  try {
    const ids = (db.prepare(`SELECT id FROM "${table}"`).all() as { id: number }[]).map((row) => row.id);
    db.transaction(() => {
      db.prepare("DELETE FROM files_related_mph WHERE related_type = ? AND field = ?").run(relatedType, field);
      const insert = db.prepare(
        'INSERT INTO files_related_mph (file_id, related_id, related_type, field, "order") VALUES (?, ?, ?, ?, ?)'
      );
      for (const id of ids) fileIds.forEach((fileId, index) => insert.run(fileId, id, relatedType, field, index + 1));
    })();
  } finally {
    db.close();
  }
}

/** The fixture images replaced by generated ones (see linkMedia); `count` images for a multiple media field. */
const GENERATED_BACKGROUNDS: { name: string; table: string; relatedType: string; field: string; count?: number }[] = [
  // The slideshow of the hero on top of the home page (HeroWithText.tsx)
  { name: "hero-kep", table: "components_blocks_hero_with_texts", relatedType: "blocks.hero-with-text", field: "images", count: 3 },
  // The single image hero (HeroSection.tsx)
  { name: "hero-szekcio", table: "components_blocks_hero_sections", relatedType: "blocks.hero-section", field: "image" },
  // The background of the newsletter block on the home page (Subscribe.tsx)
  { name: "hirlevel-hatter", table: "components_blocks_subscribes", relatedType: "blocks.subscribe", field: "image" },
  // The default background behind the title of every list page (ContentListHeadline.tsx)
  { name: "fejlec-hatter", table: "globals", relatedType: "api::global.global", field: "defaultPageHeadlineBackground" },
];

/**
 * Creates the tours of support/tours.ts and the reports and blog posts of support/articles.ts,
 * published, in Hungarian, each with an image of its own - the list and signup tests work with
 * those, on either fixture database.
 *
 * This is the global setup rather than a setup project on purpose: a project dependency only
 * runs in UI mode while it is ticked in the project filter, and without it every one of these
 * tests fails on an empty list. The global setup runs on every start, UI mode included, once
 * the web servers are up.
 *
 * The database copy lives for the whole run (and for the whole UI mode session), so an entry
 * that is already there is left alone. They are created one after the other, in the order
 * listed: the lists are sorted newest first, so that order decides which page each one lands on.
 *
 * The home page hero, the newsletter block and the list page titles get generated backgrounds
 * as well (linkMedia).
 *
 * The images land in server/public/uploads, the dev Strapi's folder too, so the returned
 * teardown deletes the ones uploaded here at the end of the run (the web servers are still up
 * then), and leftovers of an aborted run are swept away first.
 */
export default async function globalSetup() {
  await removeLeftoverSeedImages();
  const request = await playwrightRequest.newContext();
  const uploaded: number[] = [];
  let token = "";
  try {
    token = await apiToken(request);
    const headers = { Authorization: `Bearer ${token}` };
    let imageIndex = 0;

    for (const { endpoint, entries } of SEEDS) {
      const existing = await request.get(`${STRAPI_URL}/api/${endpoint}`, {
        headers,
        params: { locale: "hu", "pagination[pageSize]": "100", "fields[0]": "slug", "filters[slug][$startsWith]": "e2e-" },
      });
      await ensureOk(existing, `listing the ${endpoint}`);
      const existingSlugs = new Set(((await existing.json()) as { data: { slug: string }[] }).data.map((entry) => entry.slug));

      for (const { slug, title, en, data } of entries) {
        const index = imageIndex++;
        if (existingSlugs.has(slug)) continue;
        const image = await uploadImage(request, token, slug, title, index);
        uploaded.push(image);
        const response = await request.post(`${STRAPI_URL}/api/${endpoint}`, {
          headers,
          params: { locale: "hu", status: "published" },
          data: { data: { title, slug, disabled: false, image, ...data } },
        });
        await ensureOk(response, `creating ${endpoint}/${slug}`);
        if (!en) continue;
        const { data: created } = (await response.json()) as { data: { documentId: string } };
        const translation = await request.put(`${STRAPI_URL}/api/${endpoint}/${created.documentId}`, {
          headers,
          params: { locale: "en", status: "published" },
          data: { data: { disabled: false, image, ...data, ...en } },
        });
        await ensureOk(translation, `translating ${endpoint}/${slug}`);
      }
    }

    for (const { name, table, relatedType, field, count = 1 } of GENERATED_BACKGROUNDS) {
      const backgrounds: number[] = [];
      for (let i = 1; i <= count; i++) {
        backgrounds.push(await uploadImage(request, token, count > 1 ? `${name}-${i}` : name, null, imageIndex++));
      }
      uploaded.push(...backgrounds);
      linkMedia(backgrounds, table, relatedType, field);
    }
  } finally {
    await request.dispose();
  }

  return async function removeSeedImages() {
    const teardown = await playwrightRequest.newContext();
    try {
      for (const id of uploaded) {
        // Deleting through Strapi removes the generated size variants as well
        await teardown.delete(`${STRAPI_URL}/api/upload/files/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      }
    } catch {
      // Strapi is already gone - removeLeftoverSeedImages() sweeps them up on the next start
    } finally {
      await teardown.dispose();
    }
  };
}
