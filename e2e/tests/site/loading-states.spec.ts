import { expect, test, type Locator, type Page, type Request } from "@playwright/test";
import { getTexts } from "@client/i18n/texts";
import { AUTH_PATHS, createConfirmedUser, logIn, newUser, registerForm } from "../../support/auth";
import { profilePage } from "../../support/profile";
import { hu, openPage, uniqueEmail } from "../../support/site";
import {
  completeProfileData,
  dismissListNotice,
  fillDate,
  fillProfile,
  isoDateIn,
  OPEN_TOUR,
  PAGED_TOURS_WORD,
  pageIndicatorText,
  pickOption,
  searchTours,
  signupDialog,
  TOUR_PATHS,
  tourList,
  tourPage,
} from "../../support/tours";

// What the visitor sees while the server is working. Not a use case of its own, so there is no
// docs page and no use case ID - the forms themselves are covered by their own spec files.

const isServerAction = (request: Request) => request.method() === "POST" && !!request.headers()["next-action"];
const isNavigation = (request: Request) =>
  request.method() === "GET" && !!request.headers()["rsc"] && !request.headers()["next-router-prefetch"];

/** Holds the matching requests back until release() is called, as a slow server would. */
async function holdRequests(page: Page, matches: (request: Request) => boolean) {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  const held: string[] = [];
  await page.route("**/*", async (route) => {
    if (matches(route.request())) {
      held.push(route.request().url());
      await released;
    }
    await route.fallback();
  });
  return { release, held };
}

const spinnerIn = (scope: Locator) => scope.locator(".inline-spinner");

/** The button shows that it is working, cannot be pressed again, and still says what it does. */
async function expectBusyButton(button: Locator) {
  await expect(button).toHaveAttribute("aria-busy", "true");
  await expect(button).toBeDisabled();
  await expect(spinnerIn(button)).toBeVisible();
}

test.describe("Töltésjelzés", () => {
  test("Regisztráció: a gomb jelzi a várakozást, és nem küldhető el kétszer", async ({ page }) => {
    await openPage(page, AUTH_PATHS.register);
    const form = registerForm(page);
    const user = newUser("toltes");
    await form.email.fill(user.email);
    await form.password.fill(user.password);
    await form.passwordConfirmation.fill(user.password);
    await form.terms.check();
    const server = await holdRequests(page, isServerAction);

    await form.submit.dblclick();

    await expectBusyButton(form.submit);
    await expect.poll(() => server.held.length).toBe(1);
    // Still so a while later: the flag lasts until the answer, not just for the reCAPTCHA token
    await page.waitForTimeout(1_000);
    await expectBusyButton(form.submit);
    expect(server.held).toHaveLength(1);
    server.release();
    await expect(form.alert(hu.MESSAGES.registrationEmailSent)).toBeVisible();
  });

  test("Hírlevél: a gomb a válasz után újra használható", async ({ page }) => {
    await openPage(page, "/");
    const section = page.locator("section.newsletter");
    const submit = section.getByRole("button");
    await section.getByRole("textbox").fill(uniqueEmail());
    const server = await holdRequests(page, isServerAction);

    await submit.click();

    await expectBusyButton(submit);
    server.release();
    await expect(section.getByRole("alert")).toHaveText(hu.MESSAGES.succesfullySubscribed);
    await expect(submit).toBeEnabled();
    await expect(spinnerIn(submit)).toHaveCount(0);
  });

  test("Kapcsolatfelvétel", async ({ page }) => {
    await openPage(page, "/");
    const section = page.locator("section#contact-request");
    const submit = section.getByRole("button", { name: hu.CONTACT_REQUEST_SUBMIT_LABEL, exact: true });
    const server = await holdRequests(page, isServerAction);

    // Left empty: the answer is an error, after which the form can be sent again
    await submit.click();

    await expectBusyButton(submit);
    server.release();
    await expect(section.getByLabel(hu.CONTACT_REQUEST_NAME_LABEL)).toHaveAccessibleDescription(hu.MESSAGES.invalidName);
    await expect(submit).toBeEnabled();
  });

  test("Túrajelentkezés: küldés közben a dialógus nem zárható be, a hiba benne jelenik meg", async ({ page, request }) => {
    test.slow();
    const user = await createConfirmedUser(request, newUser("toltes-tura"));
    await fillProfile(request, user, completeProfileData());
    await openPage(page, AUTH_PATHS.login);
    await logIn(page, user);
    await expect(page).toHaveURL(new RegExp(`${AUTH_PATHS.profile}$`));
    await openPage(page, TOUR_PATHS.tour(OPEN_TOUR.slug));
    const dialog = signupDialog(page);

    await tourPage(page).signupButton.click();
    await dialog.next.click();
    await dialog.field(hu.SIGNUP_TRAVEL_BIRTH_PLACE).fill("Pécs");
    await fillDate(page, dialog.date(hu.SIGNUP_TRAVEL_BIRTH_DATE), "1990-05-14");
    await pickOption(page, dialog.select(hu.SIGNUP_TRAVEL_DOCUMENT_TYPE), hu.SIGNUP_DOCUMENT_TYPE_PASSPORT);
    await dialog.field(hu.SIGNUP_TRAVEL_DOCUMENT_NUMBER).fill("AB123456");
    await fillDate(page, dialog.date(hu.SIGNUP_TRAVEL_DOCUMENT_ISSUE_DATE), isoDateIn(-365));
    await fillDate(page, dialog.date(hu.SIGNUP_TRAVEL_DOCUMENT_EXPIRY_DATE), isoDateIn(3 * 365));
    await dialog.next.click();
    await dialog.next.click();
    await dialog.checkbox(hu.SIGNUP_CONFIRM_AWAIT_EMAIL_LABEL).check();
    // The login has expired in the meantime, so the signup is turned down
    await page.context().clearCookies({ name: "jwt" });
    const server = await holdRequests(page, isServerAction);

    await dialog.submit.click();

    await expectBusyButton(dialog.submit);
    await expect(dialog.back).toBeDisabled();
    await page.keyboard.press("Escape");
    await expect(dialog.submit).toBeVisible();

    server.release();
    await expect(dialog.submit).toBeEnabled();
    await expect(dialog.dialog.getByRole("alert").filter({ hasText: hu.MESSAGES.loginRequired })).toBeVisible();
  });

  test("Profil: mentés, hírlevél-kapcsoló és kijelentkezés a fejlécből", async ({ page, request, isMobile }) => {
    const user = await createConfirmedUser(request, newUser("toltes-profil"));
    await openPage(page, AUTH_PATHS.login);
    await logIn(page, user);
    await expect(page).toHaveURL(new RegExp(`${AUTH_PATHS.profile}$`));
    const profile = profilePage(page);

    await profile.field(hu.FORM_LABELS.city).fill("Pécs");
    const saving = await holdRequests(page, isServerAction);
    await profile.save.click();
    await expectBusyButton(profile.save);
    saving.release();
    await expect(spinnerIn(profile.save)).toHaveCount(0);

    const toggling = await holdRequests(page, isServerAction);
    const subscribed = await profile.newsletterCheckbox.isChecked();
    await profile.newsletterCheckbox.click();
    await expect(profile.newsletterCheckbox).toHaveAttribute("aria-busy", "true");
    await expect(spinnerIn(profile.newsletter)).toBeVisible();
    toggling.release();
    await expect(profile.newsletterCheckbox).toBeChecked({ checked: !subscribed });
    await expect(spinnerIn(profile.newsletter)).toHaveCount(0);

    const header = page.locator("header.site-header");
    const loggingOut = await holdRequests(page, isServerAction);
    if (isMobile) {
      await header.getByRole("button", { name: hu.HEADER_MENU_TOGGLE_LABEL, exact: true }).click();
      await header.getByRole("button", { name: hu.AUTH_LOGOUT_LABEL, exact: true }).click();
    } else {
      await header.getByRole("button", { name: hu.HEADER_ACCOUNT_MENU_LABEL, exact: true }).click();
      await page.getByRole("menuitem", { name: hu.AUTH_LOGOUT_LABEL }).click();
    }
    await expect(spinnerIn(header).filter({ visible: true })).toHaveCount(1);
    loggingOut.release();
    await expect(page).toHaveURL(new RegExp(`${AUTH_PATHS.login}$`));
    await expect(spinnerIn(header)).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveClass(/nav-menu-open/);
  });

  test("Lista: keresés és lapozás", async ({ page }) => {
    await openPage(page, TOUR_PATHS.list);
    await dismissListNotice(page);
    const list = tourList(page);
    const search = list.section.locator(".search");

    const searching = await holdRequests(page, isNavigation);
    await list.search.fill(PAGED_TOURS_WORD);
    await expect(spinnerIn(search)).toBeVisible();
    searching.release();
    await searchTours(page, PAGED_TOURS_WORD);
    await expect(spinnerIn(search)).toHaveCount(0);

    const paging = await holdRequests(page, isNavigation);
    await list.nextPage.click();
    await expect(list.nextPage).toHaveAttribute("aria-busy", "true");
    await expect(spinnerIn(list.nextPage)).toBeVisible();
    paging.release();
    await expect(list.pageIndicator).toHaveText(pageIndicatorText(2, 2));
    await expect(spinnerIn(list.pagination)).toHaveCount(0);
  });

  test("Túranaptár: másik év betöltése", async ({ page }) => {
    await openPage(page, "/");
    const calendar = page.locator("section.tour-calendar");
    const weeks = calendar.locator(".tour-calendar__weeks");
    const server = await holdRequests(page, isServerAction);

    // Back to last December, whatever month it is now
    const previous = calendar.getByRole("button", { name: hu.CALENDAR_PREV_MONTH_ARIA, exact: true });
    for (let month = new Date().getMonth(); month >= 0; month--) await previous.click();

    await expect(weeks).toHaveAttribute("aria-busy", "true");
    await expect(spinnerIn(calendar)).toBeVisible();
    server.release();
    await expect(weeks).not.toHaveAttribute("aria-busy");
    await expect(spinnerIn(calendar)).toHaveCount(0);
  });

  test("Nyelvváltás", async ({ page, isMobile }) => {
    const en = getTexts("en");
    await openPage(page, "/");
    const header = page.locator("header.site-header");
    const server = await holdRequests(page, isNavigation);

    if (isMobile) {
      await header.getByRole("button", { name: hu.HEADER_MENU_TOGGLE_LABEL, exact: true }).click();
      await header.getByRole("radiogroup", { name: hu.LANGUAGE_SWITCHER_LABEL }).getByText(hu.LANGUAGE_NAMES.en, { exact: true }).click();
    } else {
      await header.getByRole("button", { name: hu.LANGUAGE_SWITCHER_LABEL, exact: true }).click();
      await page.getByRole("menuitem", { name: hu.LANGUAGE_NAMES.en }).click();
    }
    await expect(spinnerIn(header).filter({ visible: true })).toHaveCount(1);
    server.release();

    await expect.poll(() => new URL(page.url()).pathname).toBe("/en");
    await expect(header.getByRole("navigation", { name: en.HEADER_NAV_LABEL, exact: true })).toHaveCount(1);
    await expect(spinnerIn(header)).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveClass(/nav-menu-open/);
  });
});
