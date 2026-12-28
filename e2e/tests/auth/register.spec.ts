import { expect, test, type Page } from "@playwright/test";
import { getTexts } from "@client/i18n/texts";
import { getStrapiTexts } from "@server/i18n/get-strapi-texts";
import { SYSTEM_EMAIL_ENGLISH_BELOW_NOTE, SYSTEM_EMAIL_SUBJECT_BILINGUAL } from "@server/i18n/texts-strapi";
import {
  AUTH_PATHS,
  confirmationLinkOf,
  createConfirmedUser,
  createUnconfirmedUser,
  forgotPasswordForm,
  logIn,
  newUser,
  registerForm,
  resetLinkOf,
  waitForConfirmationMail,
  waitForResetMail,
  type TestUser,
} from "../../support/auth";
import { docScreenshot, useCase } from "../../support/docs";
import { waitForMail, type OutboxMail } from "../../support/outbox";
import { STRAPI_URL } from "../../support/servers";
import { hu, openPage } from "../../support/site";

// Docs: docs-site/src/content/docs/fiok/regisztracio.mdx

/** The e-mail texts the server sends - assertions read from here, never from literals. */
const mailTexts = getStrapiTexts("hu");

/** Fills in every field of the register form; the terms checkbox is left to the test. */
async function fillRegisterForm(page: Page, { email, password }: TestUser, confirmation = password) {
  const form = registerForm(page);
  await form.email.fill(email);
  await form.password.fill(password);
  await form.passwordConfirmation.fill(confirmation);
  return form;
}

/** Renders a sent e-mail in its own tab, the way a mail client shows it. */
async function openMail(page: Page, mail: OutboxMail) {
  const mailPage = await page.context().newPage();
  await mailPage.setContent(mail.html, { waitUntil: "load" });
  if (mail.previewUrl) test.info().annotations.push({ type: "Ethereal", description: mail.previewUrl });
  return mailPage;
}

test.describe("Regisztráció", () => {
  test.beforeEach(async ({ page }) => {
    await openPage(page, AUTH_PATHS.register);
  });

  test("Sikeres regisztráció és az e-mail cím megerősítése", useCase("UC-REG-01"), async ({ page }) => {
    const user = newUser("regisztracio");
    const form = await fillRegisterForm(page, user);

    // The live checklist ticks every rule of the password policy
    for (const rule of hu.PASSWORD_RULES) {
      await expect(form.passwordRule(rule.label)).toHaveClass(/auth-page__password-rule--met/);
    }
    await form.terms.check();
    await docScreenshot(form.card, "UC-REG-01-form");

    await form.submit.click();

    await expect(form.alert(hu.MESSAGES.registrationEmailSent)).toBeVisible();
    await expect(form.backToLogin).toBeVisible();
    await docScreenshot(form.card, "UC-REG-01-success");

    // The confirmation e-mail carries the link to confirm the address with
    const mail = await waitForConfirmationMail(user.email);
    const mailPage = await openMail(page, mail);
    const confirmButton = mailPage.getByRole("link", { name: mailTexts.EMAIL_CONFIRMATION_BUTTON_LABEL }).first();
    await expect(confirmButton).toHaveAttribute("href", confirmationLinkOf(mail)!);
    await docScreenshot(mailPage.locator("body"), "UC-REG-01-email");

    // Strapi confirms the address and sends the visitor on to the site
    await confirmButton.click();
    await expect(mailPage).toHaveURL(new RegExp(`${AUTH_PATHS.confirmEmail}$`));
    await expect(mailPage.getByRole("heading", { name: hu.AUTH_CONFIRM_EMAIL_TITLE })).toBeVisible();
    await expect(mailPage.getByText(hu.MESSAGES.confirmEmailSuccess)).toBeVisible();
    await docScreenshot(mailPage.locator(".auth-page__card"), "UC-REG-01-confirmed");
    await mailPage.close();

    // ...after which the new account can log in, and is subscribed to the newsletter
    await openPage(page, AUTH_PATHS.login);
    await logIn(page, user);
    await expect(page).toHaveURL(new RegExp(`${AUTH_PATHS.profile}$`));
    await expect(page.locator(".profile-identity__email")).toHaveText(user.email);
    await expect(page.getByLabel(hu.PROFILE_NEWSLETTER_SUBSCRIBE_LABEL)).toBeChecked();
  });

  test("Hiányzó vagy hibás adatok", useCase("UC-REG-02"), async ({ page }) => {
    const form = registerForm(page);

    // The terms have to be accepted - the form is not sent without it
    await fillRegisterForm(page, newUser());
    await form.submit.click();
    await expect(form.termsError).toBeVisible();
    await expect(form.alert(hu.MESSAGES.registrationEmailSent)).toHaveCount(0);
    await docScreenshot(form.card, "UC-REG-02-terms");

    // Accepting them clears the error
    await form.terms.check();
    await expect(form.termsError).toHaveCount(0);

    // A weak password: the checklist shows which rules are still missing
    await fillRegisterForm(page, { email: "teszt@pelda", password: "jelszo" });
    const [lengthRule, mixedCaseRule, specialRule] = hu.PASSWORD_RULES;
    await expect(form.passwordRule(lengthRule.label)).toHaveClass(/auth-page__password-rule--met/);
    await expect(form.passwordRule(mixedCaseRule.label)).not.toHaveClass(/auth-page__password-rule--met/);
    await expect(form.passwordRule(specialRule.label)).not.toHaveClass(/auth-page__password-rule--met/);

    // ...and sending it anyway names the problem under each field
    await form.submit.click();
    await expect(form.email).toHaveAccessibleDescription(hu.MESSAGES.emailInvalid);
    await expect(form.password).toHaveAccessibleDescription(hu.MESSAGES.passwordNeedsUppercase);
    await docScreenshot(form.card, "UC-REG-02-invalid");

    // The two passwords have to match
    const user = newUser();
    await fillRegisterForm(page, user, `${user.password}x`);
    await form.submit.click();
    await expect(form.passwordConfirmation).toHaveAccessibleDescription(hu.MESSAGES.passwordMismatch);
    await expect(form.email).not.toHaveAccessibleDescription(hu.MESSAGES.emailInvalid);
    await expect(form.alert(hu.MESSAGES.registrationEmailSent)).toHaveCount(0);
    await docScreenshot(form.card, "UC-REG-02-mismatch");
  });

  test("Már regisztrált, de még meg nem erősített e-mail cím", useCase("UC-REG-03"), async ({ page, request }) => {
    const user = await createUnconfirmedUser(request, newUser("megerositetlen"));
    await waitForConfirmationMail(user.email);

    const form = await fillRegisterForm(page, user);
    await form.terms.check();
    await form.submit.click();

    await expect(form.alert(hu.MESSAGES.emailNotConfirmed)).toBeVisible();
    await expect(form.resendLink).toBeVisible();
    await docScreenshot(form.card, "UC-REG-03-not-confirmed");

    // A new confirmation e-mail can be requested right from the message
    await form.resendLink.click();
    await expect(form.alert(hu.MESSAGES.confirmationEmailResent)).toBeVisible();
    await expect(form.resendLink).toHaveCount(0);
    await docScreenshot(form.card, "UC-REG-03-resent");

    const resent = await waitForConfirmationMail(user.email, 2);
    expect(confirmationLinkOf(resent)).toBeTruthy();
  });

  test("Már regisztrált e-mail cím", useCase("UC-REG-04"), async ({ page, request }) => {
    const user = await createConfirmedUser(request, newUser("foglalt"));

    const form = await fillRegisterForm(page, { ...user, password: "Masik!jelszo1" });
    await form.terms.check();
    await form.submit.click();

    await expect(form.alert(hu.MESSAGES.emailAlreadyTaken)).toBeVisible();
    await expect(form.resendLink).toHaveCount(0);
    await docScreenshot(form.card, "UC-REG-04-taken");
  });

  test("Érvénytelen vagy már felhasznált megerősítő link", useCase("UC-REG-05"), async ({ page }) => {
    // The link is opened on Strapi, which sends the visitor back to the site with the outcome
    await page.goto(`${STRAPI_URL}/api/auth/email-confirmation?confirmation=ervenytelen-kod`);

    await expect(page).toHaveURL(new RegExp(`${AUTH_PATHS.confirmEmail}\\?error=invalid$`));
    await expect(page.getByText(hu.MESSAGES.confirmEmailFailed)).toBeVisible();
    await docScreenshot(page.locator(".auth-page__card"), "UC-REG-05-invalid-link");
  });

  test("Regisztráció az angol oldalon", useCase("UC-REG-06"), async ({ page }) => {
    const en = getTexts("en");
    const user = newUser("angol");
    await openPage(page, "/en/register");
    const form = registerForm(page, en);

    await expect(form.card.getByRole("link", { name: en.AUTH_TERMS_LINK_LABEL })).toHaveAttribute("href", `/en${en.TERMS_LINK}`);
    await form.email.fill(user.email);
    await form.password.fill(user.password);
    await form.passwordConfirmation.fill(user.password);
    await form.terms.check();
    await form.submit.click();
    await expect(form.alert(en.MESSAGES.registrationEmailSent)).toBeVisible();

    // One bilingual e-mail: Hungarian first, with a note on top about the English half
    const mail = await waitForConfirmationMail(user.email);
    expect(mail.subject).toContain(SYSTEM_EMAIL_SUBJECT_BILINGUAL.emailConfirmation);
    const mailPage = await openMail(page, mail);
    await expect(mailPage.getByText(SYSTEM_EMAIL_ENGLISH_BELOW_NOTE)).toBeVisible();

    // Each half links to its own language: the Hungarian one carries no locale
    const enMailTexts = getStrapiTexts("en");
    const link = confirmationLinkOf(mail)!;
    await expect(mailPage.getByRole("link", { name: mailTexts.EMAIL_CONFIRMATION_BUTTON_LABEL }).first()).toHaveAttribute("href", link);
    expect(link).not.toContain("locale=");
    await expect(mailPage.getByRole("link", { name: link, exact: true })).toHaveAttribute("href", link);

    const enLink = `${link}&locale=en`;
    await expect(mailPage.getByRole("link", { name: enLink, exact: true })).toHaveAttribute("href", enLink);
    await mailPage.getByRole("link", { name: enMailTexts.EMAIL_CONFIRMATION_BUTTON_LABEL }).first().click();
    await expect(mailPage).toHaveURL(new RegExp(`/en${AUTH_PATHS.confirmEmail}$`));
    await expect(mailPage.getByText(en.MESSAGES.confirmEmailSuccess)).toBeVisible();

    // A used link reports the problem in the language of the half it is in
    await mailPage.goto(enLink);
    await expect(mailPage).toHaveURL(new RegExp(`/en${AUTH_PATHS.confirmEmail}\\?error=invalid$`));
    await mailPage.close();

    // The newsletter confirmation that comes with the registration is in English
    await waitForMail(
      (sent) => sent.to.includes(user.email) && sent.subject === enMailTexts.NEWSLETTER_SIGNUP_USER_MAIL_SUBJECT
    );

    // The password reset e-mail works the same way
    await openPage(page, "/en/forgot-password");
    const forgot = forgotPasswordForm(page, en);
    await forgot.email.fill(user.email);
    await forgot.submit.click();
    const resetMail = await waitForResetMail(user.email);
    expect(resetMail.subject).toContain(SYSTEM_EMAIL_SUBJECT_BILINGUAL.forgotPassword);
    const resetLink = resetLinkOf(resetMail)!;
    expect(resetLink).not.toContain("locale=");
    const resetPage = await openMail(page, resetMail);
    await expect(resetPage.getByRole("link", { name: mailTexts.RESET_PASSWORD_BUTTON_LABEL }).first()).toHaveAttribute("href", resetLink);
    await resetPage.getByRole("link", { name: enMailTexts.RESET_PASSWORD_BUTTON_LABEL }).first().click();
    await expect(resetPage).toHaveURL(new RegExp(`/en${AUTH_PATHS.resetPassword}\\?code=[0-9a-f]+$`));
    await expect(resetPage.getByRole("heading", { name: en.AUTH_RESET_PASSWORD_TITLE })).toBeVisible();
    await resetPage.close();
  });
});
