import { redirect } from "next/navigation";
import { getTexts } from "@/i18n/texts";
import { isLocale, Route, toPublicPath } from "@/i18n/config";
import { getRequestLocale } from "@/data/locale";
import { ResetPasswordForm } from "./ResetPasswordForm";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; locale?: string }>;
}) {
  const requestLocale = await getRequestLocale();
  const { AUTH_INVALID_RESET_LINK, AUTH_RESET_PASSWORD_TITLE } = getTexts(requestLocale);
  const { code, locale } = await searchParams;

  // Strapi stores one reset URL, the Hungarian one. The link in the English half of the e-mail
  // names its language in this parameter instead (reset-password-template.ts on the server).
  if (code && isLocale(locale) && locale !== requestLocale) {
    redirect(toPublicPath(`${Route.ResetPassword}?code=${encodeURIComponent(code)}`, locale));
  }

  if (!code) {
    return (
      <main className="auth-page">
        <div className="auth-page__card">
          <p className="auth-page__greeting">{AUTH_INVALID_RESET_LINK}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="auth-page">
      <div className="auth-page__card">
        <h1 className="auth-page__title">{AUTH_RESET_PASSWORD_TITLE}</h1>
        <ResetPasswordForm code={code} />
      </div>
    </main>
  );
}
