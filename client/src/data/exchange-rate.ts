import "server-only";

/** The daily reference rates of the European Central Bank: free, no API key, updated on working days. */
const ECB_RATES_URL = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml";
const RATE_CACHE_SECONDS = 60 * 60 * 24;
const FETCH_TIMEOUT_MS = 3_000;
const RETRY_AFTER_FAILURE_MS = 10 * 60 * 1000;

let retryAt = 0;

/**
 * How many forints one euro is worth, or null when the rate is not available - the prices
 * are then shown in forints only. After a failure it waits before trying again, so an
 * outage does not hold up every page.
 */
export async function getEurHufRate(): Promise<number | null> {
  if (Date.now() < retryAt) return null;

  try {
    const res = await fetch(ECB_RATES_URL, {
      next: { revalidate: RATE_CACHE_SECONDS },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rate = Number(/currency=['"]HUF['"]\s+rate=['"]([\d.]+)['"]/.exec(await res.text())?.[1]);
    if (!(rate > 0)) throw new Error("No HUF rate in the response");
    return rate;
  } catch (error) {
    console.error("Failed to fetch the EUR/HUF rate:", error);
    retryAt = Date.now() + RETRY_AFTER_FAILURE_MS;
    return null;
  }
}
