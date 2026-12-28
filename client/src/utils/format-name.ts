import type { Locale } from "@/i18n/config";

type NameField = "lastName" | "firstName";
type PersonName = Partial<Record<NameField, string | null>>;

/** Only Hungarian puts the family name first; every other language starts with the given name. */
const isFamilyNameFirst = (locale: Locale) => locale === "hu";

/** The order the two name fields are shown in - for text inputs and label / value lists. */
export function nameFieldOrder(locale: Locale): NameField[] {
  return isFamilyNameFirst(locale) ? ["lastName", "firstName"] : ["firstName", "lastName"];
}

/** The full name in the order of the language; a missing part is left out. */
export function formatFullName(name: PersonName, locale: Locale): string {
  return nameFieldOrder(locale)
    .map((field) => name[field]?.trim())
    .filter(Boolean)
    .join(" ");
}

/**
 * The author of a report or blog post. Strapi stores it as one text shared by every language,
 * in Hungarian order ("Venczel Tibor"), so the other languages get it swapped here.
 *
 * Only a name of exactly two capitalized words is swapped: with more words ("Dr. Kis Anna",
 * "Nagy Kis Anna") there is no telling where the family name ends, so those stay as written.
 * Several authors can be listed separated by commas.
 */
export function formatAuthor(author: string | null | undefined, locale: Locale): string | undefined {
  if (!author || isFamilyNameFirst(locale)) return author ?? undefined;

  return author
    .split(",")
    .map((name) => name.trim().replace(/^(\p{Lu}\S*[^\s.])\s+(\p{Lu}\S*)$/u, "$2 $1"))
    .join(", ");
}
