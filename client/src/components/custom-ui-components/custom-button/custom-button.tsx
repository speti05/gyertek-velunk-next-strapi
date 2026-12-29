"use client";

import React from "react";
import { type ButtonProps, Button } from "@mui/material";
import InlineSpinner from "../custom-circular-progress/inline-spinner";

interface CustomButtonProps extends Omit<ButtonProps, "loading" | "loadingIndicator" | "loadingPosition"> {
  children: React.ReactNode;
  /**
   * Waiting for the server: a spinner stands before the label and the button cannot be pressed.
   * Not MUI's own `loading`, whose indicator hides the label or sits at the edge of a wide button.
   */
  loading?: boolean;
}

const CustomButton: React.FC<CustomButtonProps> = ({
  children,
  className,
  loading = false,
  disabled,
  startIcon,
  ...props
}) => {
  const classNames = ["custom-button", loading ? "custom-button--loading" : "", className ?? ""];
  return (
    <Button
      className={classNames.filter(Boolean).join(" ")}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      startIcon={loading ? <InlineSpinner /> : startIcon}
      {...props}
      suppressHydrationWarning
    >
      {children}
    </Button>
  );
};

export default CustomButton;
