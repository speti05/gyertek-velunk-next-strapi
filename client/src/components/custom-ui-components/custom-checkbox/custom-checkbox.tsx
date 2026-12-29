"use client";

import { useTexts } from "@/context/locale-context";

import React from "react";
import Checkbox, { CheckboxProps } from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormControl from "@mui/material/FormControl";
import FormHelperText from "@mui/material/FormHelperText";
import InlineSpinner from "../custom-circular-progress/inline-spinner";
import { MandatoryIndicator } from "../mandatory-indicator/mandatory-indicator";

type CustomCheckboxProps = CheckboxProps & {
  label?: React.ReactNode;
  error?: boolean;
  helperText?: string;
  isMandatory?: boolean;
  /** A change is being saved: a spinner takes the place of the box. It stays focusable, so the caller ignores clicks meanwhile. */
  loading?: boolean;
};

export const CustomCheckbox: React.FC<CustomCheckboxProps> = ({
  label,
  error = false,
  helperText,
  isMandatory = false,
  loading = false,
  slotProps,
  ...props
}) => {
  const { MANDATORY_CHECKBOX_TOOLTIP } = useTexts();
  return (
    <FormControl error={error}>
      <FormControlLabel
        control={
          <Checkbox
            slotProps={{
              input: {
                suppressHydrationWarning: true,
                "aria-busy": loading || undefined,
                ...((slotProps?.input as object) ?? {}),
              },
            }}
            {...props}
            // 24px like the box itself (theme.tsx), so the label does not move
            {...(loading && {
              icon: <InlineSpinner size="24px" />,
              checkedIcon: <InlineSpinner size="24px" />,
            })}
          />
        }
        label={
          isMandatory ? (
            <>
              {label} <MandatoryIndicator tooltipText={MANDATORY_CHECKBOX_TOOLTIP} />
            </>
          ) : (
            label
          )
        }
      />
      {helperText && <FormHelperText>{helperText}</FormHelperText>}
    </FormControl>
  );
};
