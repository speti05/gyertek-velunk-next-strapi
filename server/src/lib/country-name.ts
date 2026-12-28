/**
 * The visible name of a stored country. Profiles and event signups store the ISO 3166-1
 * alpha-2 code ("HU"); a country the visitor typed in at signup is not a code and is
 * returned as it is. The client's counterpart is client/src/utils/european-countries.ts.
 */
export function getCountryName(stored: string | null | undefined, locale: string): string | undefined {
  if (!stored) return undefined;
  if (!/^[A-Z]{2}$/.test(stored)) return stored;
  return new Intl.DisplayNames(locale, { type: "region" }).of(stored) ?? stored;
}
