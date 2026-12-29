"use client";

import React from "react";
import CustomCircularProgress from "./custom-circular-progress";

interface InlineSpinnerProps {
  /** Defaults to the height of the surrounding text. */
  size?: string;
}

/**
 * A spinner in the size and colour of the text it stands in. Decorative: mark the element that
 * is waiting with aria-busy instead, so its accessible name stays the same meanwhile.
 */
const InlineSpinner: React.FC<InlineSpinnerProps> = ({ size = "1em" }) => (
  // sx outranks the theme, which paints every spinner green
  <CustomCircularProgress
    className="inline-spinner"
    size={size}
    // The arc starts out as a dot: the faint full ring makes the spinner visible at once
    enableTrackSlot
    aria-hidden="true"
    sx={{ color: "inherit", flexShrink: 0 }}
  />
);

export default InlineSpinner;
