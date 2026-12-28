import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";

/**
 * The countries offered in the billing-address and country-of-birth selects, by their
 * ISO 3166-1 alpha-2 code.
 *
 * The **code** is what gets stored on the profile and on an event signup, so it means the
 * same in every language. Never print a stored country directly: getCountryName() turns it
 * into the visible name. A new locale needs a column here, or the build fails.
 */
const COUNTRIES = {
  AL: { hu: "Albánia", en: "Albania" },
  AD: { hu: "Andorra", en: "Andorra" },
  AT: { hu: "Ausztria", en: "Austria" },
  AZ: { hu: "Azerbajdzsán", en: "Azerbaijan" },
  BY: { hu: "Belarusz", en: "Belarus" },
  BE: { hu: "Belgium", en: "Belgium" },
  BA: { hu: "Bosznia-Hercegovina", en: "Bosnia and Herzegovina" },
  BG: { hu: "Bulgária", en: "Bulgaria" },
  CY: { hu: "Ciprus", en: "Cyprus" },
  CZ: { hu: "Csehország", en: "Czechia" },
  DK: { hu: "Dánia", en: "Denmark" },
  EE: { hu: "Észtország", en: "Estonia" },
  FI: { hu: "Finnország", en: "Finland" },
  FR: { hu: "Franciaország", en: "France" },
  GR: { hu: "Görögország", en: "Greece" },
  GE: { hu: "Grúzia", en: "Georgia" },
  NL: { hu: "Hollandia", en: "Netherlands" },
  HR: { hu: "Horvátország", en: "Croatia" },
  IE: { hu: "Írország", en: "Ireland" },
  IS: { hu: "Izland", en: "Iceland" },
  KZ: { hu: "Kazahsztán", en: "Kazakhstan" },
  XK: { hu: "Koszovó", en: "Kosovo" },
  PL: { hu: "Lengyelország", en: "Poland" },
  LV: { hu: "Lettország", en: "Latvia" },
  LI: { hu: "Liechtenstein", en: "Liechtenstein" },
  LT: { hu: "Litvánia", en: "Lithuania" },
  LU: { hu: "Luxemburg", en: "Luxembourg" },
  MK: { hu: "Macedónia", en: "North Macedonia" },
  HU: { hu: "Magyarország", en: "Hungary" },
  MT: { hu: "Málta", en: "Malta" },
  MD: { hu: "Moldova", en: "Moldova" },
  MC: { hu: "Monaco", en: "Monaco" },
  ME: { hu: "Montenegró", en: "Montenegro" },
  DE: { hu: "Németország", en: "Germany" },
  NO: { hu: "Norvégia", en: "Norway" },
  IT: { hu: "Olaszország", en: "Italy" },
  RU: { hu: "Oroszország", en: "Russia" },
  PT: { hu: "Portugália", en: "Portugal" },
  RO: { hu: "Románia", en: "Romania" },
  SM: { hu: "San Marino", en: "San Marino" },
  ES: { hu: "Spanyolország", en: "Spain" },
  CH: { hu: "Svájc", en: "Switzerland" },
  SE: { hu: "Svédország", en: "Sweden" },
  RS: { hu: "Szerbia", en: "Serbia" },
  SK: { hu: "Szlovákia", en: "Slovakia" },
  SI: { hu: "Szlovénia", en: "Slovenia" },
  TR: { hu: "Törökország", en: "Turkey" },
  UA: { hu: "Ukrajna", en: "Ukraine" },
  VA: { hu: "Vatikán", en: "Vatican City" },
} as const satisfies Record<string, Record<Locale, string>>;

export type CountryCode = keyof typeof COUNTRIES;

export const DEFAULT_COUNTRY: CountryCode = "HU";

/** The "Other" option of the country-of-birth select. Only form state: the typed name is stored. */
export const OTHER_COUNTRY = "other";

export interface CountryOption {
  /** Persisted, language independent. */
  value: CountryCode;
  /** Shown in the select, translated. */
  name: string;
}

export function isCountryCode(value: string): value is CountryCode {
  return Object.hasOwn(COUNTRIES, value);
}

/**
 * The visible name of a stored country. A country of birth outside the list is typed in by
 * the visitor and stored as free text, so anything that is not a known code is returned
 * as it is.
 */
export function getCountryName(stored: string | null | undefined, locale: Locale): string {
  if (!stored) return "";
  return isCountryCode(stored) ? COUNTRIES[stored][locale] : stored;
}

/**
 * The country list for a locale, sorted alphabetically by the visible label - a dropdown
 * that reads in Hungarian order while showing English names is hard to scan.
 */
export function getEuropeanCountries(locale: Locale = DEFAULT_LOCALE): CountryOption[] {
  return (Object.keys(COUNTRIES) as CountryCode[])
    .map((code) => ({ value: code, name: COUNTRIES[code][locale] }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
}
