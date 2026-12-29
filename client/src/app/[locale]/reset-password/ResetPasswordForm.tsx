"use client";

import { useTexts } from "@/context/locale-context";

import { useActionState, useRef, useState } from "react";
import { resetPasswordAction } from "@/data/auth-actions";
import CustomTextInput from "@/components/custom-ui-components/custom-text-input/custom-text-input";
import { SubmitButton } from "@/components/SubmitButton";
import { CustomAlertMessage } from "@/components/custom-ui-components/custom-alert/custom-alert-message";
import { useRecaptchaSubmit } from "@/hooks/use-recaptcha-submit";
import { MAX_PASSWORD } from "@/components/custom-ui-components/custom-text-input/input-length-limits";
import { PasswordStrengthHint } from "@/components/PasswordStrengthHint";

const INITIAL_STATE = {
  zodErrors: null,
  errorMessage: null,
};

function ResetPasswordFormInner({ code }: { code: string }) {
  const { AUTH_NEW_PASSWORD_LABEL, AUTH_CONFIRM_PASSWORD_LABEL, AUTH_SAVE_LABEL } = useTexts();
  const [formState, formAction] = useActionState(resetPasswordAction, INITIAL_STATE);
  const [password, setPassword] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const [handleSubmit, isPending] = useRecaptchaSubmit(formRef, formAction, "reset_password");

  return (
    <form ref={formRef} className="auth-page__form" onSubmit={handleSubmit}>
      <input suppressHydrationWarning type="hidden" name="code" value={code} />
      <CustomTextInput
        id="password"
        label={AUTH_NEW_PASSWORD_LABEL}
        name="password"
        type="password"
        error={formState?.zodErrors?.password?.[0]}
        onChange={(e) => setPassword((e.target as HTMLInputElement).value)}
        slotProps={{ htmlInput: { maxLength: MAX_PASSWORD } }}
      />
      <PasswordStrengthHint password={password} />
      <CustomTextInput
        id="passwordConfirmation"
        label={AUTH_CONFIRM_PASSWORD_LABEL}
        name="passwordConfirmation"
        type="password"
        error={formState?.zodErrors?.passwordConfirmation?.[0]}
        slotProps={{ htmlInput: { maxLength: MAX_PASSWORD } }}
      />
      <CustomAlertMessage errorMessage={formState?.errorMessage} />
      <div className="auth-page__buttons">
        <SubmitButton text={AUTH_SAVE_LABEL} color="primary" loading={isPending} />
      </div>
    </form>
  );
}

export function ResetPasswordForm({ code }: { code: string }) {
  return <ResetPasswordFormInner code={code} />;
}
