import { EMAIL_HEADER_ATTACHMENT } from "./header-attachment";
import { getTransporter } from "./mailer";
import { sendMailWithRetry } from "./send-with-retry";
import { emailWrapper } from "./templates/layout";
import { userEmailContent, adminEmailContent } from "./templates/newsletter-signup";
import { getSiteSettings } from "./get-site-settings";
import { getClientUrl } from "../config/client-url";
import { getAdminTexts, getStrapiTexts, type Locale } from "../../i18n/get-strapi-texts";

export const sendNewsletterSignupEmails = async (subscriberEmail: string, locale: Locale) => {
  const texts = getStrapiTexts(locale);
  const adminTexts = getAdminTexts();
  const transporter = await getTransporter();
  const siteUrl = getClientUrl();
  const { organizationName } = await getSiteSettings();

  console.info(`Sending newsletter signup emails for ${subscriberEmail}`);

  await sendMailWithRetry(transporter, {
    from: `"${organizationName}" <${process.env.SMTP_USER}>`,
    to: subscriberEmail,
    subject: texts.NEWSLETTER_SIGNUP_USER_MAIL_SUBJECT,
    html: emailWrapper(siteUrl, userEmailContent(texts, subscriberEmail), texts.SYSTEM_EMAIL_SUBJECT.newsletterSignup, texts, organizationName),
    attachments: [EMAIL_HEADER_ATTACHMENT],
  }, "newsletter-signup-user");

  await sendMailWithRetry(transporter, {
    from: `"${organizationName}" <${process.env.SMTP_USER}>`,
    to: process.env.ADMIN_EMAIL,
    subject: adminTexts.NEWSLETTER_SIGNUP_ADMIN_MAIL_SUBJECT,
    html: emailWrapper(siteUrl, adminEmailContent(adminTexts, subscriberEmail), adminTexts.SYSTEM_EMAIL_SUBJECT.newsletterSignup, adminTexts, organizationName),
    attachments: [EMAIL_HEADER_ATTACHMENT],
  }, "newsletter-signup-admin");

  console.info(`Newsletter signup emails sent for ${subscriberEmail}`);
};
