import type { Locale } from "@/i18n/config";

/**
 * Prices are stored in Strapi as a digits-only string. Anything else is stripped so an
 * older entry typed as "90 000" or "90.000" still reads as 90000 rather than 90.
 */
export function parsePrice(price: string | number | null | undefined): number {
  if (typeof price === "number") return price;
  if (!price) return 0;
  const digits = price.replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

/** By hand rather than through Intl: hu-HU would group with a space, the site uses a dot. */
const THOUSANDS_SEPARATOR: Record<Locale, string> = { hu: ".", en: "," };

/** Groups the thousands: 90000 -> "90.000" in Hungarian, "90,000" in English. */
export function formatPrice(price: string | number | null | undefined, locale: Locale): string {
  return Math.round(parsePrice(price))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, THOUSANDS_SEPARATOR[locale]);
}

/**
 * The forint price as a rounded, informative euro amount ("≈ €41"), or null without a rate.
 * Rounded to 1, 5 or 10 euros depending on its size, so it does not read as an exact price.
 * The confirmation e-mail does the same (server/src/lib/email/templates/event-signup.ts).
 */
export function formatEuroEstimate(
  price: string | number | null | undefined,
  eurHufRate: number | null,
  locale: Locale
): string | null {
  const forints = parsePrice(price);
  if (!eurHufRate || forints <= 0) return null;
  const euros = forints / eurHufRate;
  const step = euros < 100 ? 1 : euros < 500 ? 5 : 10;
  const rounded = Math.max(1, Math.round(euros / step) * step);
  return `≈\u00A0€${formatPrice(rounded, locale)}`;
}
