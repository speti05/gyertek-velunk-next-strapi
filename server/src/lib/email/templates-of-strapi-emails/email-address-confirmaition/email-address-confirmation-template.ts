import { writeFileSync } from "fs";
import { emailHeader, emailFooter, bilingualDivider, englishBelowNote } from "../../templates/layout";
import { getClientUrl } from "../../../config/client-url";
import { DEFAULT_LOCALE, getStrapiTexts, type Locale } from "../../../../i18n/get-strapi-texts";
import { SYSTEM_EMAIL_ENGLISH_BELOW_NOTE, SYSTEM_EMAIL_SUBJECT_BILINGUAL } from "../../../../i18n/texts-strapi";

const SITE_URL = getClientUrl();

const HU = getStrapiTexts("hu");
const EN = getStrapiTexts("en");

/**
 * Each half links to the site in its own language. The locale is a query parameter because
 * Strapi knows a single target URL per e-mail type: the redirect that follows the
 * confirmation reads it (auth.emailConfirmation in lib/auth/auth-overrides.ts).
 */
const localeParam = (lang: Locale) => (lang === DEFAULT_LOCALE ? "" : `&locale=${lang}`);

const content = (t: ReturnType<typeof getStrapiTexts>, lang: Locale) => `
  <tr>
    <td bgcolor="#ffffff" lang="${lang}" style="padding:48px 48px 40px;">
      <p style="font-family:'Source Sans 3',Arial,sans-serif;color:#333333;font-size:16px;line-height:26px;margin:0 0 12px;">
        ${t.EMAIL_GREETING("<strong><%= USER.username %></strong>")}
      </p>
      <p style="font-family:'Source Sans 3',Arial,sans-serif;color:#555555;font-size:16px;line-height:26px;margin:0 0 32px;">
        ${t.EMAIL_CONFIRMATION_INTRO}
      </p>

      <table width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td align="center" style="padding-bottom:32px;">
            <a href="<%= URL %>?confirmation=<%= CODE %>${localeParam(lang)}"
               style="display:inline-block;font-family:'Source Sans 3',Arial,sans-serif;font-size:16px;font-weight:600;color:#ffffff;background-color:#377F76;text-decoration:none;padding:14px 36px;border-radius:8px;letter-spacing:0.5px;">
              ${t.EMAIL_CONFIRMATION_BUTTON_LABEL}
            </a>
          </td>
        </tr>
      </table>

      <table width="100%" cellpadding="0" cellspacing="0" border="0"
             style="border-radius:8px;overflow:hidden;border-left:4px solid #4FB6A9;">
        <tr>
          <td bgcolor="#F1E8D9" style="padding:16px 20px;">
            <p style="font-family:'Source Sans 3',Arial,sans-serif;color:#70634C;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin:0 0 6px;">
              ${t.EMAIL_FALLBACK_LINK_LABEL}
            </p>
            <a href="<%= URL %>?confirmation=<%= CODE %>${localeParam(lang)}"
               style="font-family:'Source Sans 3',Arial,sans-serif;color:#377F76;font-size:13px;word-break:break-all;text-decoration:none;">
              <%= URL %>?confirmation=<%= CODE %>${localeParam(lang)}
            </a>
          </td>
        </tr>
      </table>

      <p style="font-family:'Source Sans 3',Arial,sans-serif;color:#888888;font-size:14px;line-height:22px;margin:32px 0 0;">
        ${t.EMAIL_CONFIRMATION_DISCLAIMER}
      </p>
    </td>
  </tr>
`;

const year = new Date().getFullYear();

const html = `<!DOCTYPE html>
<html lang="hu">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@300;400;600&display=swap');
  </style>
</head>
<body style="margin:0;padding:0;font-family:'Source Sans 3',Arial,sans-serif;background-color:#F1E8D9;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F1E8D9">
    <tr>
      <td align="center" style="padding:30px 20px;">
        <table width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.12);">
          ${emailHeader(SYSTEM_EMAIL_SUBJECT_BILINGUAL.emailConfirmation, HU)}
          ${englishBelowNote(SYSTEM_EMAIL_ENGLISH_BELOW_NOTE)}
          ${content(HU, "hu")}
          ${bilingualDivider()}
          ${content(EN, "en")}
          ${emailFooter(SITE_URL, year, HU, HU.SITE_NAME)}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

const outputPath = process.argv[2];
if (!outputPath) {
  console.error("Usage: ts-node email-address-confirmation-template.ts <output.html>");
  process.exit(1);
}
writeFileSync(outputPath, html, "utf-8");
console.log(`Written to: ${outputPath}`);
console.log(`Subject: ${SYSTEM_EMAIL_SUBJECT_BILINGUAL.emailConfirmation} - ${HU.SITE_NAME}`);
