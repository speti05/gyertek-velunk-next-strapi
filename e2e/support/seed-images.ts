import { readdir, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

const SERVER_DIR = path.resolve(__dirname, "../../server");

/** Where the e2e Strapi's local upload provider writes - the dev Strapi's folder as well. */
const UPLOADS_DIR = path.join(SERVER_DIR, "public/uploads");

/**
 * Every seeded image is uploaded under a name starting with this. Strapi turns it into
 * `e2e_seed_…` and adds its own `thumbnail_` / `small_` … variants, so the leftovers on disk
 * can be told apart from the real uploads by it.
 */
export const SEED_IMAGE_PREFIX = "e2e-seed-";
const ON_DISK_MARKER = "e2e_seed_";

// The server's sharp - the e2e package does not need a copy of its own
type Sharp = (input: Buffer) => { jpeg: (options: { quality: number }) => { toBuffer: () => Promise<Buffer> } };
const sharp = createRequire(path.join(SERVER_DIR, "package.json"))("sharp") as Sharp;

const escapeXml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** A ridge line across the picture, from left to right. */
function ridge(baseY: number, amplitude: number, seed: number, width: number, height: number) {
  const points: string[] = [`0,${height}`];
  for (let x = 0; x <= width; x += width / 12) {
    const y = baseY - amplitude * Math.abs(Math.sin(x / 140 + seed) + 0.5 * Math.sin(x / 61 + seed * 2.3));
    points.push(`${Math.round(x)},${Math.round(y)}`);
  }
  points.push(`${width},${height}`);
  return points.join(" ");
}

/** The title on a dark band at the bottom - centred and kept narrow: the cards crop the middle square. */
const caption = (title: string, hue: number, width: number, height: number) => `
  <rect y="${height - 150}" width="${width}" height="150" fill="hsl(${hue}, 40%, 18%)" fill-opacity="0.75"/>
  <text x="${width / 2}" y="${height - 62}" text-anchor="middle" font-family="Arial, DejaVu Sans, sans-serif"
    font-size="40" font-weight="bold" fill="white">${escapeXml(title)}</text>`;

/**
 * A landscape of its own for each seeded entry (tour, report, blog post): mountains in a colour
 * scheme picked by the index, and the title over them - so the cards and the pages show a real
 * image, and the entries can be told apart on a screenshot. Without a title it is a plain
 * landscape, for a background (the hero, the newsletter block).
 */
export async function seedImage(title: string | null, index: number): Promise<Buffer> {
  const width = 1200;
  const height = 800;
  const hue = (index * 47 + 150) % 360;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="hsl(${hue}, 55%, 78%)"/>
          <stop offset="1" stop-color="hsl(${(hue + 30) % 360}, 60%, 92%)"/>
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#sky)"/>
      <circle cx="${220 + ((index * 83) % 760)}" cy="170" r="70" fill="hsl(45, 95%, 75%)"/>
      <polygon points="${ridge(430, 190, index, width, height)}" fill="hsl(${hue}, 25%, 55%)"/>
      <polygon points="${ridge(540, 150, index + 1.7, width, height)}" fill="hsl(${hue}, 30%, 40%)"/>
      <polygon points="${ridge(660, 90, index + 3.1, width, height)}" fill="hsl(${hue}, 35%, 27%)"/>
      ${title === null ? "" : caption(title, hue, width, height)}
    </svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toBuffer();
}

/**
 * Deletes the image files of earlier runs from the uploads folder. A finished run removes
 * its own through the API (global-setup.ts), this catches those of an aborted one - the
 * database copy that referenced them is gone already.
 */
export async function removeLeftoverSeedImages() {
  const files = await readdir(UPLOADS_DIR).catch(() => [] as string[]);
  await Promise.all(
    files.filter((file) => file.includes(ON_DISK_MARKER)).map((file) => rm(path.join(UPLOADS_DIR, file), { force: true }))
  );
}
