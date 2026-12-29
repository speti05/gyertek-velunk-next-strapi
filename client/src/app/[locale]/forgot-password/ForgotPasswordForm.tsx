"use client";

import { useLocalizedPath, useTexts } from "@/context/locale-context";

import { useActionState, useRef } from "react";
import CustomLink from "@/components/custom-ui-components/custom-link/custom-link";
import { forgotPasswordAction } from "@/data/auth-actions";
import CustomTextInput from "@/components/custom-ui-components/custom-text-input/custom-text-input";
import { SubmitButton } from "@/components/SubmitButton";
import { CustomAlertMessage } from "@/components/custom-ui-components/custom-alert/custom-alert-message";
import { useRecaptchaSubmit } from "@/hooks/use-recaptcha-submit";
import { MAX_EMAIL } from "@/components/custom-ui-components/custom-text-input/input-length-limits";
import { Route } from "@/i18n/config";

const INITIAL_STATE = {
  zodErrors: null,
  errorMessage: null,
  successMessage: null,
};

function ForgotPasswordFormInner() {
  const { AUTH_BACK_TO_LOGIN, AUTH_FORGOT_PASSWORD_TITLE, FORM_LABELS } = useTexts();
  const localizePath = useLocalizedPath();
  const [formState, formAction] = useActionState(forgotPasswordAction, INITIAL_STATE);
  const formRef = useRef<HTMLFormElement>(null);
  const [handleSubmit, isPending] = useRecaptchaSubmit(formRef, formAction, "forgot_password");

  return (
    <>
      {formState?.successMessage ? (
        <CustomAlertMessage successMessage={formState.successMessage} />
      ) : (
        <form ref={formRef} className="auth-page__form" onSubmit={handleSubmit}>
          <CustomTextInput
            id="email"
            label={FORM_LABELS.email}
            name="email"
            type="email"
            error={formState?.zodErrors?.email?.[0]}
            slotProps={{ htmlInput: { maxLength: MAX_EMAIL } }}
          />
          <CustomAlertMessage errorMessage={formState?.errorMessage} />
          <div className="auth-page__buttons">
            <SubmitButton text={AUTH_FORGOT_PASSWORD_TITLE} color="primary" loading={isPending} />
          </div>
        </form>
      )}
      <p className="auth-page__forgot-link">
        <CustomLink href={localizePath(Route.Login)} color="secondary">{AUTH_BACK_TO_LOGIN}</CustomLink>
      </p>
    </>
  );
}

export function ForgotPasswordForm() {
  return <ForgotPasswordFormInner />;
}
