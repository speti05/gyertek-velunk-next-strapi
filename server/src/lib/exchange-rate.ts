/** The daily reference rates of the European Central Bank: free, no API key, updated on working days. */
const ECB_RATES_URL = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml";
const RATE_CACHE_MS = 24 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 3_000;

let cached: { rate: number; fetchedAt: number } | null = null;

/**
 * How many forints one euro is worth. When the rate cannot be refreshed the last known one
 * is used; null if there is none, and the e-mail then states the price in forints only.
 * The client's counterpart is client/src/data/exchange-rate.ts.
 */
export async function getEurHufRate(): Promise<number | null> {
  if (cached && Date.now() - cached.fetchedAt < RATE_CACHE_MS) return cached.rate;

  try {
    const res = await fetch(ECB_RATES_URL, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rate = Number(/currency=['"]HUF['"]\s+rate=['"]([\d.]+)['"]/.exec(await res.text())?.[1]);
    if (!(rate > 0)) throw new Error("No HUF rate in the response");
    cached = { rate, fetchedAt: Date.now() };
  } catch (error) {
    console.error("Failed to fetch the EUR/HUF rate:", error);
  }
  return cached?.rate ?? null;
}
