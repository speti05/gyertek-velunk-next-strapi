"use client";

import { useLocalizedPath, useTexts } from "@/context/locale-context";

import { useActionState, useRef } from "react";
import { authAction } from "@/data/auth-actions";
import CustomTextInput from "@/components/custom-ui-components/custom-text-input/custom-text-input";
import { SubmitButton } from "@/components/SubmitButton";
import { CustomAlertMessage } from "@/components/custom-ui-components/custom-alert/custom-alert-message";
import CustomLink from "@/components/custom-ui-components/custom-link/custom-link";
import { useRecaptchaSubmit } from "@/hooks/use-recaptcha-submit";
import { MAX_EMAIL, MAX_PASSWORD } from "@/components/custom-ui-components/custom-text-input/input-length-limits";
import { Route } from "@/i18n/config";

const INITIAL_STATE = {
  zodErrors: null,
  errorMessage: null,
};

/** A notice rendered above the form, e.g. the reason the visitor was sent back here. */
type AuthFormProps = { notice?: string };

function AuthFormInner({ notice }: AuthFormProps) {
  const { AUTH_LOGIN_LABEL, AUTH_REGISTER_LABEL, AUTH_DIVIDER_LABEL, AUTH_PASSWORD_LABEL, AUTH_FORGOT_PASSWORD_LABEL, AUTH_NO_ACCOUNT_HINT, FORM_LABELS } = useTexts();
  const localizePath = useLocalizedPath();
  const [formState, formAction] = useActionState(authAction, INITIAL_STATE);
  const formRef = useRef<HTMLFormElement>(null);
  const [handleSubmit, isPending] = useRecaptchaSubmit(formRef, formAction, "auth");

  return (
    <>
      <h1 className="auth-page__title">{AUTH_LOGIN_LABEL}</h1>
      <CustomAlertMessage warningMessage={notice} />
      <form ref={formRef} className="auth-page__form" onSubmit={handleSubmit}>
        <input suppressHydrationWarning type="hidden" name="mode" defaultValue="login" />
        <CustomTextInput
          id="email"
          label={FORM_LABELS.email}
          name="email"
          type="email"
          error={formState?.zodErrors?.email?.[0]}
          slotProps={{ htmlInput: { maxLength: MAX_EMAIL } }}
        />
        <CustomTextInput
          id="password"
          label={AUTH_PASSWORD_LABEL}
          name="password"
          type="password"
          error={formState?.zodErrors?.password?.[0]}
          slotProps={{ htmlInput: { maxLength: MAX_PASSWORD } }}
        />
        <CustomAlertMessage errorMessage={formState?.errorMessage} />
        <div className="auth-page__buttons">
          <SubmitButton text={AUTH_LOGIN_LABEL} color="primary" loading={isPending} />
        </div>
        <div className="auth-page__divider">{AUTH_DIVIDER_LABEL}</div>
        <p className="auth-page__hint hint">
          {AUTH_NO_ACCOUNT_HINT}{" "}
          <CustomLink href={localizePath(Route.Register)} color="primary">
            {AUTH_REGISTER_LABEL}
          </CustomLink>
        </p>
        <p className="auth-page__forgot-link hint">
          <CustomLink href={localizePath(Route.ForgotPassword)} color="secondary">
            {AUTH_FORGOT_PASSWORD_LABEL}
          </CustomLink>
        </p>
      </form>
    </>
  );
}

export function AuthForm({ notice }: AuthFormProps) {
  return <AuthFormInner notice={notice} />;
}
