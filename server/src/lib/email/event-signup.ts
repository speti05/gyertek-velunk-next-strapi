import { EMAIL_HEADER_ATTACHMENT } from "./header-attachment";
import { getTransporter } from "./mailer";
import { sendMailWithRetry } from "./send-with-retry";
import { emailWrapper } from "./templates/layout";
import { userEmailContent, adminEmailContent } from "./templates/event-signup";
import { getSiteSettings } from "./get-site-settings";
import { getTravelContractAttachment } from "./travel-contract-attachment";
import { getEurHufRate } from "../exchange-rate";
import { getClientUrl } from "../config/client-url";
import { getAdminTexts, getStrapiTexts, type Locale } from "../../i18n/get-strapi-texts";

interface CompanionData {
  lastName: string;
  firstName: string;
  phone: string;
  birthCountry: string;
  birthPlace: string;
  birthDate: string;
  documentType: string;
  documentNumber: string;
  documentIssueDate: string;
  documentExpiryDate: string;
  allergies: string;
  fbLink: string;
}

export const sendSignupEmails = async (
  signupData: {
  userEmail: string;
  firstName: string;
  lastName: string;
  eventName: string;
  /** The Hungarian title - the admin notification is always in Hungarian */
  adminEventName: string;
  telephone: string;
  billingCountry?: string;
  billingCity?: string;
  billingZip?: string;
  billingStreet?: string;
  billingHouseNumber?: string;
  wantInvoice?: boolean;
  companyName?: string;
  taxNumber?: string;
  birthCountry?: string;
  birthPlace?: string;
  birthDate?: string;
  documentType?: string;
  documentNumber?: string;
  documentIssueDate?: string;
  documentExpiryDate?: string;
  allergies?: string;
  fbLink?: string;
  companions?: CompanionData[];
  notes?: string;
  eventPrice?: string;
  },
  locale: Locale
) => {
  const texts = getStrapiTexts(locale);
  const adminTexts = getAdminTexts();
  const transporter = await getTransporter();
  const {
    userEmail, firstName, lastName, eventName, adminEventName, telephone,
    billingCountry, billingCity, billingZip, billingStreet, billingHouseNumber,
    wantInvoice, companyName, taxNumber,
    birthCountry, birthPlace, birthDate,
    documentType, documentNumber, documentIssueDate, documentExpiryDate,
    allergies, fbLink, companions, notes, eventPrice,
  } = signupData;
  const siteUrl = getClientUrl();
  const settings = await getSiteSettings();
  const { organizationName, contactEmail, bankAccountNumber, bankBeneficiaryName } = settings;

  // Foreign visitors get a euro estimate next to the amount due
  const eurHufRate = locale === "hu" ? null : await getEurHufRate();

  console.info(
    `Sending event signup emails for ${userEmail} (${firstName} ${lastName}) for event ${eventName}`
  );

  const travelContractAttachment = await getTravelContractAttachment(locale).catch((err) => {
    console.error("Failed to build travel contract attachment:", err);
    return null;
  });

  await sendMailWithRetry(transporter, {
    from: `"${organizationName}" <${process.env.SMTP_USER}>`,
    to: userEmail,
    subject: texts.EVENT_SIGNUP_USER_MAIL_SUBJECT(eventName),
    html: emailWrapper(
      siteUrl,
      userEmailContent(texts, firstName, lastName, eventName, eventPrice, 1 + (companions?.length ?? 0), bankAccountNumber, bankBeneficiaryName, contactEmail, organizationName, eurHufRate),
      texts.SYSTEM_EMAIL_SUBJECT.eventSignup,
      texts,
      organizationName
    ),
    attachments: travelContractAttachment
      ? [EMAIL_HEADER_ATTACHMENT, travelContractAttachment]
      : [EMAIL_HEADER_ATTACHMENT],
  }, "event-signup-user");

  await sendMailWithRetry(transporter, {
    from: `"${adminTexts.EVENT_SIGNUP_FROM_NAME(organizationName)}" <${process.env.SMTP_USER}>`,
    to: process.env.ADMIN_EMAIL,
    subject: adminTexts.EVENT_SIGNUP_ADMIN_MAIL_SUBJECT(adminEventName),
    html: emailWrapper(
      siteUrl,
      adminEmailContent(adminTexts, {
        firstName, lastName, userEmail, eventName: adminEventName, telephone,
        billingCountry, billingCity, billingZip, billingStreet, billingHouseNumber,
        wantInvoice, companyName, taxNumber,
        birthCountry, birthPlace, birthDate,
        documentType, documentNumber, documentIssueDate, documentExpiryDate,
        allergies, fbLink, companions, notes,
        visitorLocale: locale,
      }),
      adminTexts.SYSTEM_EMAIL_SUBJECT.eventSignupAdmin,
      adminTexts,
      organizationName
    ),
    attachments: [EMAIL_HEADER_ATTACHMENT],
  }, "event-signup-admin");

  console.info(`Event signup emails sent for ${userEmail}, event: ${eventName}`);
};
