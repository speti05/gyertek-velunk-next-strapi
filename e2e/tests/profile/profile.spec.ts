import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { getCountryName } from "@client/utils/european-countries";
import { formatDate } from "@client/utils/format-date";
import { formatPrice } from "@client/utils/format-price";
import { getTexts } from "@client/i18n/texts";
import { MAIN_BLOG_POST } from "../../support/articles";
import { AUTH_PATHS, createConfirmedUser, logIn, newUser } from "../../support/auth";
import { isoDateIn } from "../../support/content-list";
import { docScreenshot, useCase } from "../../support/docs";
import { profilePage, signupDetail, signUpForTour } from "../../support/profile";
import { hu, openPage, reloadPage } from "../../support/site";
import { completeProfileData, fillProfile, OPEN_TOUR, PAGED_TOURS, TOUR_PATHS, type ProfileData } from "../../support/tours";

// Docs: docs-site/src/content/docs/fiok/profil.mdx

const onPath = (path: string) => new RegExp(`${path}$`);

/** A price the way the site prints it: "90.000 Ft" (Price.tsx, with a non-breaking space). */
const price = (amount: number) => `${formatPrice(amount, "hu")} ${hu.CURRENCY}`;

/** An account that is logged in on `page` and looks at its profile - filled in when `profile` is given. */
async function openOwnProfile(page: Page, request: APIRequestContext, prefix: string, profile?: ProfileData) {
  const user = await createConfirmedUser(request, newUser(prefix));
  if (profile) await fillProfile(request, user, profile);
  await openPage(page, AUTH_PATHS.login);
  await logIn(page, user);
  await expect(page).toHaveURL(onPath(AUTH_PATHS.profile));
  return user;
}

/** Fills the fields of the profile form that `data` holds. */
async function fillForm(page: Page, data: Partial<ProfileData>) {
  const profile = profilePage(page);
  const labels: Record<Exclude<keyof ProfileData, "country">, string> = {
    lastName: hu.FORM_LABELS.lastName,
    firstName: hu.FORM_LABELS.firstName,
    phone: hu.FORM_LABELS.phone,
    city: hu.FORM_LABELS.city,
    zip: hu.FORM_LABELS.zip,
    street: hu.FORM_LABELS.street,
    houseNumber: hu.FORM_LABELS.houseNumber,
  };
  for (const [field, label] of Object.entries(labels) as [keyof typeof labels, string][]) {
    if (data[field] !== undefined) await profile.field(label).fill(data[field]!);
  }
}

test.describe("Profil", () => {
  test("Az adatok kitöltése és módosítása", useCase("UC-PROFILE-01"), async ({ page, request }) => {
    await openOwnProfile(page, request, "profil-kitoltes");
    const profile = profilePage(page);
    const data = completeProfileData();

    // A new account has only its e-mail address - the form says what is missing
    await expect(profile.alert(hu.PROFILE_INCOMPLETE_WARNING)).toBeVisible();
    await expect(profile.save).toBeDisabled();
    await docScreenshot(profile.basicData, "UC-PROFILE-01-empty");

    await fillForm(page, data);
    await expect(profile.save).toBeEnabled();
    await profile.save.click();
    await expect(profile.alert(hu.MESSAGES.profileSaveSuccess)).toBeVisible();
    await expect(profile.alert(hu.PROFILE_INCOMPLETE_WARNING)).toHaveCount(0);
    await expect(profile.identity).toContainText(`${data.lastName} ${data.firstName}`);
    await docScreenshot(profile.basicData, "UC-PROFILE-01-saved");

    // Once saved, the name and the phone number are locked; the address stays editable
    await reloadPage(page);
    await expect(profile.field(hu.FORM_LABELS.lastName)).toHaveValue(data.lastName);
    await expect(profile.field(hu.FORM_LABELS.lastName)).toBeDisabled();
    await expect(profile.field(hu.FORM_LABELS.firstName)).toBeDisabled();
    await expect(profile.field(hu.FORM_LABELS.phone)).toBeDisabled();
    await expect(profile.alert(hu.PROFILE_BASIC_DATA_READONLY_INFO)).toBeVisible();
    await expect(profile.field(hu.FORM_LABELS.city)).toBeEnabled();
    await expect(profile.save).toBeDisabled();

    await profile.field(hu.FORM_LABELS.city).fill("Szeged");
    await profile.field(hu.FORM_LABELS.zip).fill("6720");
    await profile.save.click();
    await expect(profile.alert(hu.MESSAGES.profileSaveSuccess)).toBeVisible();
    await reloadPage(page);
    await expect(profile.field(hu.FORM_LABELS.city)).toHaveValue("Szeged");
    await expect(profile.field(hu.FORM_LABELS.zip)).toHaveValue("6720");
    await docScreenshot(profile.basicData, "UC-PROFILE-01-locked");
  });

  test("Hiányzó vagy hibás adatok", useCase("UC-PROFILE-02"), async ({ page, request }) => {
    await openOwnProfile(page, request, "profil-hibas");
    const profile = profilePage(page);

    // Only a phone number, and not a valid one
    await fillForm(page, { phone: "123" });
    await profile.save.click();

    const errors: [string, string][] = [
      [hu.FORM_LABELS.lastName, hu.MESSAGES.invalidLastName],
      [hu.FORM_LABELS.firstName, hu.MESSAGES.invalidFirstName],
      [hu.FORM_LABELS.phone, hu.MESSAGES.invalidTelephone],
      [hu.FORM_LABELS.city, hu.MESSAGES.invalidCity],
      [hu.FORM_LABELS.zip, hu.MESSAGES.invalidZip],
      [hu.FORM_LABELS.street, hu.MESSAGES.invalidStreet],
      [hu.FORM_LABELS.houseNumber, hu.MESSAGES.invalidHouseNumber],
    ];
    for (const [label, message] of errors) {
      await expect(profile.field(label)).toHaveAccessibleDescription(message.trim());
    }
    await docScreenshot(profile.basicData, "UC-PROFILE-02-errors");

    // Nothing was saved: the form still asks for the data
    await reloadPage(page);
    await expect(profile.alert(hu.PROFILE_INCOMPLETE_WARNING)).toBeVisible();
    await expect(profile.field(hu.FORM_LABELS.phone)).toHaveValue("");

    // A phone number with spaces is not accepted either
    await fillForm(page, { ...completeProfileData(), phone: "+36 30 123 4567" });
    await profile.save.click();
    await expect(profile.field(hu.FORM_LABELS.phone)).toHaveAccessibleDescription(hu.MESSAGES.invalidTelephone.trim());
    await expect(profile.field(hu.FORM_LABELS.city)).not.toHaveAccessibleDescription(hu.MESSAGES.invalidCity.trim());
  });

  test("Hírlevél be- és kikapcsolása", useCase("UC-PROFILE-03"), async ({ page, request }) => {
    await openOwnProfile(page, request, "profil-hirlevel");
    const profile = profilePage(page);

    // Registering subscribes the account to the newsletter
    await expect(profile.newsletterCheckbox).toBeChecked();
    await docScreenshot(profile.newsletter, "UC-PROFILE-03-subscribed");

    // The box saves itself and only changes once the server answered - so a click, not uncheck()
    await profile.newsletterCheckbox.click();
    await expect(profile.newsletterAlert(hu.MESSAGES.newsletterUnsubscribeSuccess)).toBeVisible();
    await expect(profile.newsletterCheckbox).not.toBeChecked();
    await docScreenshot(profile.newsletter, "UC-PROFILE-03-unsubscribed");
    await reloadPage(page);
    await expect(profile.newsletterCheckbox).not.toBeChecked();

    await profile.newsletterCheckbox.click();
    await expect(profile.newsletterAlert(hu.MESSAGES.newsletterSubscribeSuccess)).toBeVisible();
    await expect(profile.newsletterCheckbox).toBeChecked();
    await reloadPage(page);
    await expect(profile.newsletterCheckbox).toBeChecked();
  });

  test("A túrajelentkezések a profilon", useCase("UC-PROFILE-04"), async ({ page, request }) => {
    const data = completeProfileData();
    const user = await createConfirmedUser(request, newUser("profil-turak"));
    await fillProfile(request, user, data);
    const signup = {
      wantInvoice: true,
      companyName: "Teszt Kft.",
      taxNumber: "12345678142",
      birthCountry: "HU",
      birthPlace: "Veszprém",
      birthDate: "1990-05-15",
      documentType: "id_card",
      documentNumber: "123456AB",
      documentIssueDate: isoDateIn(-2 * 365),
      documentExpiryDate: isoDateIn(8 * 365),
      allergies: "",
      fbLink: "",
      companions: [
        {
          lastName: "Társ",
          firstName: "Tamás",
          phone: "+36207654321",
          birthCountry: "DE",
          birthPlace: "Győr",
          birthDate: "1988-09-02",
          documentType: "passport",
          documentNumber: "AB1234567",
          documentIssueDate: isoDateIn(-365),
          documentExpiryDate: isoDateIn(9 * 365),
          allergies: "",
          fbLink: "",
        },
      ],
      notes: "Vegetáriánus menüt kérünk.",
    };
    await signUpForTour(request, user, data, OPEN_TOUR.slug, signup);
    await openPage(page, AUTH_PATHS.login);
    await logIn(page, user);
    await expect(page).toHaveURL(onPath(AUTH_PATHS.profile));
    const profile = profilePage(page);

    // The tour, with its start date, price and the state of the payment
    await expect(profile.tourCount).toHaveText("1");
    const tour = profile.tour(OPEN_TOUR.title);
    await expect(tour).toContainText(formatDate(isoDateIn(OPEN_TOUR.startIn), "hu"));
    await expect(tour).toContainText(price(Number(OPEN_TOUR.price)));
    await expect(tour).toContainText(hu.PROFILE_PAYMENT_PENDING);
    await docScreenshot(profile.tours, "UC-PROFILE-04-tours");

    // The details of the signup, the companion included
    await tour.getByRole("button", { name: hu.PROFILE_SIGNUP_DETAILS_SHOW }).click();
    const details = tour.locator(".profile-details__content");
    await expect(details).toBeVisible();
    await expect(signupDetail(details, hu.FORM_LABELS.city).first()).toHaveText(data.city);
    await expect(signupDetail(details, hu.SIGNUP_BILLING_COMPANY_NAME)).toHaveText("Teszt Kft.");
    await expect(signupDetail(details, hu.SIGNUP_TRAVEL_BIRTH_PLACE).first()).toHaveText("Veszprém");
    await expect(signupDetail(details, hu.SIGNUP_TRAVEL_BIRTH_COUNTRY)).toHaveText([getCountryName("HU", "hu"), getCountryName("DE", "hu")]);
    await expect(signupDetail(details, hu.SIGNUP_TRAVEL_DOCUMENT_TYPE)).toHaveText([hu.SIGNUP_DOCUMENT_TYPE_ID_CARD, hu.SIGNUP_DOCUMENT_TYPE_PASSPORT]);
    await expect(details.getByText(hu.SIGNUP_COMPANION_TITLE(1), { exact: true })).toBeVisible();
    await expect(details).toContainText("Társ Tamás");
    await expect(details).toContainText("Vegetáriánus menüt kérünk.");
    // Two travellers, so twice the price
    await expect(details.locator(".profile-details__total")).toContainText(price(Number(OPEN_TOUR.price) * 2));
    await docScreenshot(tour, "UC-PROFILE-04-details");

    // The title leads back to the tour
    await tour.getByRole("link", { name: OPEN_TOUR.title, exact: true }).click();
    await expect(page).toHaveURL(onPath(TOUR_PATHS.tour(OPEN_TOUR.slug)));

    // On the English site the same signup shows the English tour and links to its page.
    // A tour without a translation stays Hungarian and links to its Hungarian page.
    const en = OPEN_TOUR.en!;
    const untranslated = PAGED_TOURS[0];
    await signUpForTour(request, user, data, untranslated.slug, signup);
    await openPage(page, "/en/profile");
    const tourTitles = page.locator(".profile-tour__title");
    await expect(tourTitles).toHaveText([en.title, untranslated.title]);
    await expect(tourTitles.getByRole("link", { name: untranslated.title, exact: true })).toHaveAttribute(
      "href",
      TOUR_PATHS.tour(untranslated.slug),
    );
    // The countries and the document types are stored as codes, so they show in English
    const enTexts = getTexts("en");
    const enTour = page.locator(".profile-tour").filter({ hasText: en.title });
    await enTour.getByRole("button", { name: enTexts.PROFILE_SIGNUP_DETAILS_SHOW }).click();
    await expect(signupDetail(enTour, enTexts.SIGNUP_TRAVEL_BIRTH_COUNTRY)).toHaveText([getCountryName("HU", "en"), getCountryName("DE", "en")]);
    await expect(signupDetail(enTour, enTexts.SIGNUP_TRAVEL_DOCUMENT_TYPE)).toHaveText([
      enTexts.SIGNUP_DOCUMENT_TYPE_ID_CARD,
      enTexts.SIGNUP_DOCUMENT_TYPE_PASSPORT,
    ]);
    await tourTitles.getByRole("link", { name: en.title, exact: true }).click();
    await expect(page).toHaveURL(onPath(`/en/tours/${en.slug}`));
    await expect(page.getByRole("heading", { name: en.title }).first()).toBeVisible();
  });

  test("Nevek sorrendje az angol oldalon", useCase("UC-PROFILE-05"), async ({ page, request }) => {
    const en = getTexts("en");
    const data = completeProfileData();
    await openOwnProfile(page, request, "profil-angol", data);
    await expect(page.locator(".profile-identity__name")).toHaveText(`${data.lastName} ${data.firstName}`);

    // Given name first in English: the shown name, its initials and the order of the inputs
    await openPage(page, "/en/profile");
    await expect(page.locator(".profile-identity__name")).toHaveText(`${data.firstName} ${data.lastName}`);
    await expect(page.locator(".profile-identity__avatar")).toHaveText(`${data.firstName[0]}${data.lastName[0]}`);
    const nameInputs = page.locator("form.profile-form").locator("#firstName, #lastName");
    await expect(nameInputs.nth(0)).toHaveValue(data.firstName);
    await expect(nameInputs.nth(1)).toHaveValue(data.lastName);

    // The signup dialog
    await openPage(page, `/en/tours/${OPEN_TOUR.en!.slug}`);
    // Prices are grouped with a comma in English; the euro estimate depends on the ECB being reachable
    await expect(page.locator(".signup-form__details")).toContainText(`${formatPrice(OPEN_TOUR.price, "en")}\u00A0${en.CURRENCY}`);
    await page.getByRole("button", { name: en.SIGNUP_BUTTON_LABEL, exact: true }).click();
    const dialogNames = page.getByRole("dialog").locator(".signup-form__name-container input");
    await expect(dialogNames.nth(0)).toHaveValue(data.firstName);
    await expect(dialogNames.nth(1)).toHaveValue(data.lastName);

    // The author of a blog post, stored once in Hungarian order for every language
    const [familyName, givenName] = MAIN_BLOG_POST.author.split(" ");
    await openPage(page, `/en/blog/${MAIN_BLOG_POST.en!.slug}`);
    await expect(page.locator(".hero__author").filter({ visible: true })).toHaveText(`${givenName} ${familyName}`);
  });
});
