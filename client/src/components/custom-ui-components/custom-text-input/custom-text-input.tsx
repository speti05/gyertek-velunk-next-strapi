"use client";

import React, { useState } from "react";
import { useTexts } from "@/context/locale-context";
import { FormControl, TextField, TextFieldProps, InputAdornment, IconButton } from "@mui/material";
import CustomIcon from "../custom-icon/custom-icon";
import InlineSpinner from "../custom-circular-progress/inline-spinner";

type CustomTextInputInputProps = Omit<TextFieldProps, "error"> & {
  error?: string | boolean;
  /** What the value was sent for has not arrived yet: a spinner turns at the end of the field. */
  loading?: boolean;
};

const CustomTextInput = React.forwardRef<HTMLInputElement, CustomTextInputInputProps>(
  ({ error, type, slotProps, loading = false, ...props }, ref) => {
    const { AUTH_HIDE_PASSWORD_LABEL, AUTH_SHOW_PASSWORD_LABEL } = useTexts();
    const isPassword = type === "password";
    const [showPassword, setShowPassword] = useState(false);

    const passwordAdornment = isPassword ? (
      <InputAdornment position="end">
        <IconButton
          aria-label={showPassword ? AUTH_HIDE_PASSWORD_LABEL : AUTH_SHOW_PASSWORD_LABEL}
          onClick={() => setShowPassword((prev) => !prev)}
          onMouseDown={(e) => e.preventDefault()}
          edge="end"
          suppressHydrationWarning
        >
          {showPassword ? <CustomIcon name="visibilityOff" /> : <CustomIcon name="visibility" />}
        </IconButton>
      </InputAdornment>
    ) : undefined;

    const loadingAdornment = loading ? (
      <InputAdornment position="end">
        <InlineSpinner size="24px" />
      </InputAdornment>
    ) : undefined;

    return (
      <FormControl fullWidth>
        <TextField
          inputRef={ref}
          type={isPassword ? (showPassword ? "text" : "password") : type}
          {...props}
          error={!!error}
          slotProps={{
            ...(slotProps ?? {}),
            input: {
              ...((slotProps?.input as object) ?? {}),
              endAdornment: passwordAdornment ?? loadingAdornment,
              suppressHydrationWarning: true,
            },
            htmlInput: {
              "aria-busy": loading || undefined,
              ...((slotProps?.htmlInput as object) ?? {}),
              suppressHydrationWarning: true,
            },
          }}
          // a helper line is always rendered so the field keeps the same height
          // with or without an error; MUI turns a lone space into a zero-width space
          helperText={typeof error === "string" && error ? error : " "}
        />
      </FormControl>
    );
  }
);

CustomTextInput.displayName = "CustomTextInput";
export default CustomTextInput;
