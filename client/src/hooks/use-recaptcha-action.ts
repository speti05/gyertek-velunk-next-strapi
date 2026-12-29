import { useCallback, useState, useTransition } from "react";
import { useRecaptcha, isRecaptchaConfigured } from "@/components/recaptcha-provider";
import { useCookieConsent } from "@/context/cookie-consent-context";

/**
 * Sends form data to a server action along with a reCAPTCHA token.
 *
 * The returned flag is true from the click until the answer has arrived. Show the waiting with
 * this one, not with useFormStatus(): the action only starts once the token is there, by which
 * time React no longer ties it to the form, so useFormStatus() never reports it as pending.
 */
export function useRecaptchaAction(
  formAction: (formData: FormData) => void,
  action = "form_submit"
): [submit: (formData: FormData) => Promise<void>, isPending: boolean] {
  const { executeRecaptcha } = useRecaptcha();
  const { openPreferences } = useCookieConsent();
  // Plain state rather than one async transition around both steps: a token request that hangs
  // would hold up every other transition with it, page navigations included.
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSending, startTransition] = useTransition();

  const submit = useCallback(
    async (formData: FormData) => {
      if (!executeRecaptcha && isRecaptchaConfigured) {
        openPreferences();
        return;
      }

      if (executeRecaptcha) {
        setIsVerifying(true);
        formData.append("recaptchaToken", await executeRecaptcha(action));
      }

      startTransition(() => {
        formAction(formData);
      });
      setIsVerifying(false);
    },
    [executeRecaptcha, openPreferences, formAction, action]
  );

  return [submit, isVerifying || isSending];
}
