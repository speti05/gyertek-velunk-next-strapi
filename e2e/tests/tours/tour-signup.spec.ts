import { expect, test, type Page } from "@playwright/test";
import { getStrapiTexts } from "@server/i18n/get-strapi-texts";
import { getCountryName } from "@client/utils/european-countries";
import { formatPrice } from "@client/utils/format-price";
import { AUTH_PATHS, createConfirmedUser, logIn, newUser, type TestUser } from "../../support/auth";
import { docScreenshot, useCase } from "../../support/docs";
import { waitForMail, type OutboxMail } from "../../support/outbox";
import { STRAPI_URL } from "../../support/servers";
import { hu, openPage } from "../../support/site";
import {
  CLOSED_TOUR,
  completeProfileData,
  fillDate,
  fillProfile,
  isoDateIn,
  OPEN_TOUR,
  pickOption,
  signupDialog,
  TOUR_PATHS,
  tourPage,
  type ProfileData,
} from "../../support/tours";

// Docs: docs-site/src/content/docs/turak/jelentkezes.mdx
// The tours are created by global-setup.ts - see support/tours.ts

/** The e-mail texts the server sends - assertions read from here, never from literals. */
const mailTexts = getStrapiTexts("hu");

const onPath = (path: string) => new RegExp(`${path}$`);

/** A price the way the site prints it: "45.000 Ft" (Price.tsx, with a non-breaking space). */
const price = (amount: string | number) => `${formatPrice(amount, "hu")} ${hu.CURRENCY}`;

/** A travel document that is valid well past the start of the tour. */
const travelDocument = () => ({
  birthPlace: "Veszprém",
  birthDate: "1990-05-15",
  documentType: hu.SIGNUP_DOCUMENT_TYPE_ID_CARD,
  documentNumber: `${Math.floor(100000 + Math.random() * 900000)}AB`,
  issueDate: isoDateIn(-2 * 365),
  expiryDate: isoDateIn(8 * 365),
});

/** An account that is logged in on `page`, with the profile filled in when `profile` is given. */
async function loggedInUser(page: Page, request: Parameters<typeof createConfirmedUser>[0], prefix: string, profile?: ProfileData) {
  const user = await createConfirmedUser(request, newUser(prefix));
  if (profile) await fillProfile(request, user, profile);
  await openPage(page, AUTH_PATHS.login);
  await logIn(page, user);
  await expect(page).toHaveURL(onPath(AUTH_PATHS.profile));
  return user;
}

/** Fills in the "Utazási adatok" step of the dialog. */
async function fillTravelStep(page: Page, data = travelDocument()) {
  const dialog = signupDialog(page);
  await dialog.field(hu.SIGNUP_TRAVEL_BIRTH_PLACE).fill(data.birthPlace);
  await fillDate(page, dialog.date(hu.SIGNUP_TRAVEL_BIRTH_DATE), data.birthDate);
  await pickOption(page, dialog.select(hu.SIGNUP_TRAVEL_DOCUMENT_TYPE), data.documentType);
  await dialog.field(hu.SIGNUP_TRAVEL_DOCUMENT_NUMBER).fill(data.documentNumber);
  await fillDate(page, dialog.date(hu.SIGNUP_TRAVEL_DOCUMENT_ISSUE_DATE), data.issueDate);
  await fillDate(page, dialog.date(hu.SIGNUP_TRAVEL_DOCUMENT_EXPIRY_DATE), data.expiryDate);
}

/** Renders a sent e-mail in its own tab, the way a mail client shows it. */
async function openMail(page: Page, mail: OutboxMail) {
  const mailPage = await page.context().newPage();
  await mailPage.setContent(mail.html, { waitUntil: "load" });
  if (mail.previewUrl) test.info().annotations.push({ type: "Ethereal", description: mail.previewUrl });
  return mailPage;
}

test.describe("Jelentkezés túrára", () => {
  test("Jelentkezés bejelentkezés nélkül", useCase("UC-TOUR-04"), async ({ page }) => {
    await openPage(page, TOUR_PATHS.tour(OPEN_TOUR.slug));
    const tour = tourPage(page);

    // The button is there, but it only works for a logged in visitor
    await expect(tour.signupButton).toBeDisabled();
    const hint = tour.alert(hu.SIGNUP_LOGIN_REQUIRED);
    await expect(hint).toBeVisible();
    await docScreenshot(tour.signupArea, "UC-TOUR-04-login-required");

    await hint.getByRole("link", { name: hu.SIGNUP_LOGIN_LINK, exact: true }).click();
    await expect(page).toHaveURL(onPath(AUTH_PATHS.login));
  });

  test("Hiányos profillal nem lehet jelentkezni", useCase("UC-TOUR-05"), async ({ page, request }) => {
    await loggedInUser(page, request, "tura-hianyos");
    await openPage(page, TOUR_PATHS.tour(OPEN_TOUR.slug));
    const tour = tourPage(page);

    await expect(tour.signupButton).toBeDisabled();
    const hint = tour.alert(hu.SIGNUP_PROFILE_INCOMPLETE);
    await expect(hint).toBeVisible();
    await docScreenshot(tour.signupArea, "UC-TOUR-05-profile-incomplete");

    await hint.getByRole("link", { name: hu.SIGNUP_PROFILE_LINK, exact: true }).click();
    await expect(page).toHaveURL(onPath(AUTH_PATHS.profile));
  });

  test("Sikeres jelentkezés túratárssal", useCase("UC-TOUR-06"), async ({ page, request }) => {
    test.slow();
    const profile = completeProfileData();
    const user: TestUser = await loggedInUser(page, request, "tura-jelentkezes", profile);
    await openPage(page, TOUR_PATHS.tour(OPEN_TOUR.slug));
    const tour = tourPage(page);
    const dialog = signupDialog(page);

    await expect(tour.signupButton).toBeEnabled();
    await tour.signupButton.click();
    await expect(dialog.dialog).toBeVisible();

    // 1. Billing: the name and the address come from the profile and cannot be changed here
    await expect(dialog.field(hu.FORM_LABELS.lastName)).toHaveValue(profile.lastName);
    await expect(dialog.field(hu.FORM_LABELS.lastName)).toBeDisabled();
    await expect(dialog.field(hu.FORM_LABELS.city)).toHaveValue(profile.city);
    await docScreenshot(dialog.dialog, "UC-TOUR-06-billing");
    await dialog.next.click();

    // 2. Travel details of the applicant
    await expect(dialog.field(hu.SIGNUP_TRAVEL_BIRTH_PLACE)).toBeVisible();
    await fillTravelStep(page);
    await docScreenshot(dialog.dialog, "UC-TOUR-06-travel");
    await dialog.next.click();

    // 3. A companion, with the same details
    await dialog.button(hu.SIGNUP_COMPANION_ADD_BUTTON).click();
    await expect(dialog.dialog.getByText(hu.SIGNUP_COMPANION_TITLE(1), { exact: true })).toBeVisible();
    await dialog.field(hu.FORM_LABELS.lastName).fill("Társ");
    await dialog.field(hu.FORM_LABELS.firstName).fill("Tamás");
    await dialog.field(hu.FORM_LABELS.telephone).fill("+36 20 765 4321");
    await fillTravelStep(page, { ...travelDocument(), birthPlace: "Győr", birthDate: "1988-09-02" });
    await docScreenshot(dialog.dialog, "UC-TOUR-06-companions");
    await dialog.next.click();

    // 4. Summary: two travellers, so twice the price
    const summary = dialog.dialog.locator(".tour-signup-summary");
    await expect(summary).toContainText(`2 ${hu.SIGNUP_SUMMARY_TRAVELER_UNIT}`);
    await expect(summary).toContainText(`${profile.lastName} ${profile.firstName}, Társ Tamás`);
    await expect(summary).toContainText(price(Number(OPEN_TOUR.price) * 2));
    // The terms, the privacy notice and the travel contract open in a tab of their own
    for (const [label, path] of [
      [hu.SIGNUP_ASZF_BUTTON_LABEL, hu.TERMS_LINK],
      [hu.SIGNUP_PRIVACY_BUTTON_LABEL, hu.PRIVACY_LINK],
      [hu.SIGNUP_TOUR_CONTRACT_LABEL, hu.TRAVEL_CONTRACT_LINK],
    ]) {
      const [tab] = await Promise.all([page.context().waitForEvent("page"), dialog.button(label).click()]);
      await expect.poll(() => new URL(tab.url()).pathname, { message: label }).toBe(path);
      // (the visible one - while streaming, Next briefly holds the page twice, see navigation.spec.ts)
      await expect(tab.locator("h1.content-list-headline__title").filter({ visible: true })).toBeVisible();
      await tab.close();
    }
    // Sending needs the terms accepted
    await expect(dialog.submit).toBeDisabled();
    await dialog.checkbox(hu.SIGNUP_CONFIRM_AWAIT_EMAIL_LABEL).check();
    await expect(dialog.submit).toBeEnabled();
    await docScreenshot(dialog.dialog, "UC-TOUR-06-summary");
    await dialog.submit.click();

    const success = page.getByRole("dialog").filter({ hasText: hu.SIGNUP_SUCCESS_TITLE(OPEN_TOUR.title) });
    await expect(success).toBeVisible();
    await expect(success).toContainText(hu.SIGNUP_SUCCESS_CONTENT);
    await docScreenshot(success, "UC-TOUR-06-success");
    await success.getByRole("button", { name: hu.SIGNUP_SUCCESS_OK_LABEL, exact: true }).click();
    await expect(success).toHaveCount(0);
    await expect(tour.alert(hu.MESSAGES.succesfullySubscribedToEvent)).toBeVisible();

    // The confirmation e-mail, with the tour and the amount to transfer for both
    const mail = await waitForMail(
      (sent) => sent.to.includes(user.email) && sent.subject === mailTexts.EVENT_SIGNUP_USER_MAIL_SUBJECT(OPEN_TOUR.title)
    );
    const mailPage = await openMail(page, mail);
    await expect(mailPage.getByText(mailTexts.EVENT_SIGNUP_USER_TITLE)).toBeVisible();
    await expect(mailPage.getByText(OPEN_TOUR.title, { exact: true })).toBeVisible();
    await expect(mailPage.locator("body")).toContainText(`${formatPrice(Number(OPEN_TOUR.price) * 2, "hu")} ${mailTexts.CURRENCY}`);
    await docScreenshot(mailPage.locator("body"), "UC-TOUR-06-email");
    await mailPage.close();

    // The admin notification only mentions the language of the site for an English signup (UC-TOUR-09)
    const adminMail = await waitForMail(
      (sent) => sent.html.includes(`mailto:${user.email}`) && sent.subject === mailTexts.EVENT_SIGNUP_ADMIN_MAIL_SUBJECT(OPEN_TOUR.title)
    );
    expect(adminMail.html).not.toContain(mailTexts.EVENT_SIGNUP_ADMIN_ENGLISH_SITE_NOTE);

    // The tour cannot be signed up for twice
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(tour.signupButton).toBeDisabled();
    await expect(tour.alert(hu.SIGNUP_ALREADY_SIGNED_UP)).toBeVisible();
    await docScreenshot(tour.signupArea, "UC-TOUR-06-already-signed-up");

    // ...and the signup shows on the profile, waiting for the payment
    await openPage(page, AUTH_PATHS.profile);
    const signup = page.locator(".profile-tour").filter({ hasText: OPEN_TOUR.title });
    await expect(signup).toBeVisible();
    await expect(signup).toContainText(hu.PROFILE_PAYMENT_PENDING);
    await docScreenshot(signup, "UC-TOUR-06-profile");
  });

  test("Hibás adatok és a jelentkezés megszakítása", useCase("UC-TOUR-07"), async ({ page, request }) => {
    await loggedInUser(page, request, "tura-hibas", completeProfileData());
    await openPage(page, TOUR_PATHS.tour(OPEN_TOUR.slug));
    const tour = tourPage(page);
    const dialog = signupDialog(page);
    await tour.signupButton.click();

    // An invoice needs a company name and an eleven digit tax number
    await dialog.checkbox(hu.SIGNUP_BILLING_WANT_INVOICE).check();
    await dialog.next.click();
    await expect(dialog.field(hu.SIGNUP_BILLING_COMPANY_NAME)).toHaveAccessibleDescription(hu.SIGNUP_VALIDATION.required);
    await dialog.field(hu.SIGNUP_BILLING_TAX_NUMBER).fill("1234");
    await dialog.next.click();
    await expect(dialog.field(hu.SIGNUP_BILLING_TAX_NUMBER)).toHaveAccessibleDescription(hu.SIGNUP_VALIDATION.taxNumberInvalid);
    await docScreenshot(dialog.dialog, "UC-TOUR-07-invoice");

    await dialog.field(hu.SIGNUP_BILLING_COMPANY_NAME).fill("Teszt Kft.");
    await dialog.field(hu.SIGNUP_BILLING_TAX_NUMBER).fill("12345678142");
    await expect(dialog.field(hu.SIGNUP_BILLING_TAX_NUMBER)).toHaveValue("12345678-1-42");
    await dialog.next.click();

    // Nothing filled in on the travel step
    await expect(dialog.field(hu.SIGNUP_TRAVEL_BIRTH_PLACE)).toBeVisible();
    await dialog.next.click();
    await expect(dialog.field(hu.SIGNUP_TRAVEL_BIRTH_PLACE)).toHaveAccessibleDescription(hu.SIGNUP_VALIDATION.required);
    await expect(dialog.field(hu.SIGNUP_TRAVEL_DOCUMENT_NUMBER)).toHaveAccessibleDescription(hu.SIGNUP_VALIDATION.required);
    await docScreenshot(dialog.dialog, "UC-TOUR-07-required");

    // A document that runs out before the tour starts
    await fillTravelStep(page, { ...travelDocument(), expiryDate: isoDateIn(OPEN_TOUR.startIn - 5) });
    await dialog.next.click();
    await expect(dialog.error(hu.SIGNUP_VALIDATION.expiryBeforeStartDate)).toBeVisible();
    await docScreenshot(dialog.dialog, "UC-TOUR-07-expiry");
    // The step stays open until the data is right
    await expect(dialog.field(hu.SIGNUP_TRAVEL_BIRTH_PLACE)).toBeVisible();

    // Back on the first step the dialog can be closed - after a confirmation, as the data is lost
    await dialog.back.click();
    await dialog.close.click();
    const confirm = page.getByRole("dialog").filter({ hasText: hu.SIGNUP_ABORT_CONFIRM_CONTENT });
    await expect(confirm).toBeVisible();
    await docScreenshot(confirm, "UC-TOUR-07-abort");
    await confirm.getByRole("button", { name: hu.SIGNUP_ABORT_CONFIRM_CANCEL, exact: true }).click();
    await expect(dialog.dialog).toBeVisible();

    await dialog.close.click();
    await confirm.getByRole("button", { name: hu.SIGNUP_ABORT_CONFIRM_PROCEED, exact: true }).click();
    await expect(dialog.dialog).toHaveCount(0);
    // Nothing was sent: the tour can still be signed up for, and the dialog starts over
    await expect(tour.signupButton).toBeEnabled();
    await tour.signupButton.click();
    await expect(dialog.checkbox(hu.SIGNUP_BILLING_WANT_INVOICE)).not.toBeChecked();
  });

  test("Lejárt jelentkezési határidő", useCase("UC-TOUR-08"), async ({ page }) => {
    await openPage(page, TOUR_PATHS.tour(CLOSED_TOUR.slug));
    const tour = tourPage(page);

    await expect(tour.signupButton).toBeDisabled();
    await expect(tour.alert(hu.SIGNUP_DEADLINE_PASSED_WARNING)).toBeVisible();
    // The deadline says it all - the login hint is not shown on top of it
    await expect(tour.alert(hu.SIGNUP_LOGIN_REQUIRED)).toHaveCount(0);
    await docScreenshot(tour.signupArea, "UC-TOUR-08-deadline-passed");
  });

  // Through the API, with the header the site sends (localeHeader() in client/src/data/locale.ts):
  // the form itself is covered above, this is about the language of the e-mail
  test("Angol visszaigazoló e-mail az angol oldalról", useCase("UC-TOUR-09"), async ({ request }) => {
    const user = await createConfirmedUser(request, newUser("tura-angol"));
    const login = await request.post(`${STRAPI_URL}/api/auth/local`, {
      data: { identifier: user.email, password: user.password },
    });
    const { jwt } = (await login.json()) as { jwt: string };
    const events = await request.get(`${STRAPI_URL}/api/events`, {
      params: { locale: "en", "filters[slug][$eq]": OPEN_TOUR.en!.slug },
    });
    const [event] = ((await events.json()) as { data: { documentId: string }[] }).data;

    const signup = await request.post(`${STRAPI_URL}/api/event-signups`, {
      headers: { Authorization: `Bearer ${jwt}`, "x-locale": "en" },
      data: {
        data: {
          firstName: "Test",
          lastName: "Hiker",
          email: user.email,
          telephone: "+36 20 123 4567",
          billingCountry: "DE",
          birthCountry: "HU",
          documentType: "passport",
          event: { connect: [event.documentId] },
        },
      },
    });
    expect(signup.ok(), await signup.text()).toBe(true);

    const enMailTexts = getStrapiTexts("en");
    const mail = await waitForMail(
      (sent) => sent.to.includes(user.email) && sent.subject === enMailTexts.EVENT_SIGNUP_USER_MAIL_SUBJECT(OPEN_TOUR.en!.title)
    );
    expect(mail.html).toContain(enMailTexts.EVENT_SIGNUP_USER_TITLE);
    expect(mail.html).toContain('<html lang="en">');
    expect(mail.html).not.toContain(OPEN_TOUR.title);
    // Given name first in English
    expect(mail.html).toContain("Test Hiker");
    expect(mail.html).toContain(`${formatPrice(OPEN_TOUR.price, "en")} ${enMailTexts.CURRENCY}`);

    // The admin notification stays in Hungarian: texts, tour title and name order alike
    const adminMail = await waitForMail(
      (sent) => sent.html.includes(`mailto:${user.email}`) && sent.subject === mailTexts.EVENT_SIGNUP_ADMIN_MAIL_SUBJECT(OPEN_TOUR.title)
    );
    expect(adminMail.html).toContain(mailTexts.EVENT_SIGNUP_ADMIN_TITLE);
    // ...with a note that the visitor used the English site
    expect(adminMail.html).toContain(mailTexts.EVENT_SIGNUP_ADMIN_ENGLISH_SITE_NOTE);
    expect(adminMail.html).toContain('<html lang="hu">');
    expect(adminMail.html).toContain("Hiker Test");
    // ...and so do the values stored as codes
    expect(adminMail.html).toContain(getCountryName("DE", "hu"));
    expect(adminMail.html).toContain(getCountryName("HU", "hu"));
    expect(adminMail.html).toContain(mailTexts.DOCUMENT_TYPE_NAMES.passport);
  });
});
