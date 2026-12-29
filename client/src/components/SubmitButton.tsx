"use client";

import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";
import CustomButton from "@/components/custom-ui-components/custom-button/custom-button";

interface SubmitButtonProps extends Omit<ComponentProps<typeof CustomButton>, "children"> {
  text: string;
  /**
   * Whether the answer is still awaited. May be left out in a `<form action>`, where the button
   * finds out by itself; a form sent through useRecaptchaSubmit() has to pass the hook's flag.
   */
  loading?: boolean;
}

/** The button that sends something to the server - every form uses this one. */
export function SubmitButton({ text, loading, ...props }: Readonly<SubmitButtonProps>) {
  const { pending } = useFormStatus();
  return (
    <CustomButton
      variant="contained"
      type="submit"
      size="large"
      color="secondary"
      {...props}
      loading={loading ?? pending}
    >
      {text}
    </CustomButton>
  );
}
