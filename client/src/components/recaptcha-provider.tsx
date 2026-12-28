"use client";

import { createContext, useContext, useEffect, useMemo } from "react";
import { GoogleReCaptchaProvider, useGoogleReCaptcha } from "react-google-recaptcha-v3";
import { useCookieConsent } from "@/context/cookie-consent-context";
import { useLocale } from "@/context/locale-context";
import { useRecaptchaBadgeExpand } from "@/hooks/use-recaptcha-badge-expand";

type RecaptchaContextValue = {
  /** Never rejects: resolves to an empty token when Google refuses to issue one. */
  executeRecaptcha: ((action: string) => Promise<string>) | undefined;
};

const RecaptchaContext = createContext<RecaptchaContextValue>({ executeRecaptcha: undefined });

export function useRecaptcha() {
  return useContext(RecaptchaContext);
}

function RecaptchaBridge({ children }: { children: React.ReactNode }) {
  const { executeRecaptcha: requestToken } = useGoogleReCaptcha();

  // Google rejects the request with an empty Error when e.g. the site key does not list the
  // current domain (typically localhost). The form is submitted without a token then, and the
  // server decides: it skips the check in development and answers with an error in production.
  const executeRecaptcha = useMemo(() => {
    if (!requestToken) return undefined;
    return async (action: string) => {
      try {
        return await requestToken(action);
      } catch {
        console.warn(
          `reCAPTCHA gave no token. Is "${window.location.hostname}" among the domains of the site key?`
        );
        return "";
      }
    };
  }, [requestToken]);

  // Only mounted once the badge is actually on the page, so the listeners are not
  // hanging off the document for visitors who never load reCAPTCHA.
  useRecaptchaBadgeExpand();

  // Effects run after commit, so once this is set every form already holds executeRecaptcha.
  // The e2e tests wait for it before submitting (e2e/support/site.ts).
  useEffect(() => {
    if (!executeRecaptcha) return;
    document.body.dataset.recaptchaReady = "true";
    return () => {
      delete document.body.dataset.recaptchaReady;
    };
  }, [executeRecaptcha]);

  return (
    <RecaptchaContext.Provider value={{ executeRecaptcha }}>{children}</RecaptchaContext.Provider>
  );
}

const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;
export const isRecaptchaConfigured = !!(siteKey && !siteKey.includes("your_recaptcha"));

/**
 * Without a site key the forms submit with no token, and the server skips the check when it
 * has no secret either (data/actions.ts). Mark that as ready too, so the e2e tests - which run
 * without keys in CI - do not wait for a reCAPTCHA that never loads.
 */
function useUnconfiguredRecaptchaMarker() {
  useEffect(() => {
    if (isRecaptchaConfigured) return;
    document.body.dataset.recaptchaReady = "unconfigured";
    return () => {
      delete document.body.dataset.recaptchaReady;
    };
  }, []);
}

export function RecaptchaProvider({ children }: { children: React.ReactNode }) {
  const { recaptchaConsented } = useCookieConsent();
  const locale = useLocale();
  useUnconfiguredRecaptchaMarker();

  if (!siteKey || !isRecaptchaConfigured || !recaptchaConsented) {
    return (
      <RecaptchaContext.Provider value={{ executeRecaptcha: undefined }}>
        {children}
      </RecaptchaContext.Provider>
    );
  }

  return (
    <GoogleReCaptchaProvider reCaptchaKey={siteKey} language={locale}>
      <RecaptchaBridge>{children}</RecaptchaBridge>
    </GoogleReCaptchaProvider>
  );
}
