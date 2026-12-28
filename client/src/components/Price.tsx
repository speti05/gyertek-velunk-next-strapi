"use client";

import { useEurHufRate, useLocale, useTexts } from "@/context/locale-context";
import { formatEuroEstimate, formatPrice } from "@/utils/format-price";

interface PriceProps {
  amount: string | number | null | undefined;
  currency?: string;
  className?: string;
}

/**
 * Every price on the site goes through this component so they all share one format: the
 * thousands grouped the way the language does it, the currency after a non-breaking space.
 * Outside the Hungarian site a rounded euro estimate follows: "15,000 HUF (≈ €41)".
 */
export function Price({ amount, currency, className }: Readonly<PriceProps>) {
  const locale = useLocale();
  const euroEstimate = formatEuroEstimate(amount, useEurHufRate(), locale);
  return (
    <span className={className}>
      {formatPrice(amount, locale)}
      {currency && `\u00A0${currency}`}
      {euroEstimate && ` (${euroEstimate})`}
    </span>
  );
}

/** Says that the euro amount is only an estimate; renders nothing where none is shown. */
export function EuroPriceNote() {
  const { EURO_PRICE_NOTE } = useTexts();
  return useEurHufRate() ? <small className="euro-price-note">{EURO_PRICE_NOTE}</small> : null;
}
