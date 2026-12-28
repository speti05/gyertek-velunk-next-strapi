import { expect, type APIRequestContext, type Locator, type Page } from "@playwright/test";
import { STRAPI_URL } from "./servers";
import {
  contentList,
  dismissListNotice as dismissNotice,
  isoDateIn,
  LIST_PAGE_SIZE,
  pageIndicatorText,
  searchList,
} from "./content-list";
import { hu } from "./site";

/**
 * The tours the tour tests work with. The fixture databases cannot be relied on for them:
 * data-no-content.db holds no tour at all, and the deadline of any tour in data.db passes
 * sooner or later. So the global setup (global-setup.ts) creates these through
 * the Strapi API before the run, with dates counted from the day of the run.
 */
export type SeedTour = {
  slug: string;
  title: string;
  description: string;
  price: string;
  difficulty: number;
  /** Days from today */
  startIn: number;
  endIn: number;
  registrationDeadlineIn: number;
  /** Listed in the "Kiemelt túráink" blocks */
  featured?: boolean;
  /** The English version of the tour, when it has one */
  en?: { slug: string; title: string };
};

/** Open for signup - the signup tests use this one. Its description holds a word its title does not. */
export const OPEN_TOUR: SeedTour = {
  slug: "e2e-nyitott-tura",
  title: "E2E Nyitott túra a Bakonyban",
  description: "Kétnapos túra Zircről a Kőris-hegyre, útközben vadkörte szüretelés és éjszakázás turistaházban.",
  price: "45000",
  difficulty: 3,
  startIn: 60,
  endIn: 61,
  registrationDeadlineIn: 45,
  featured: true,
  en: { slug: "e2e-open-tour", title: "E2E Open tour in the Bakony" },
};

/** The word only the description of OPEN_TOUR contains - searching it finds the tour. */
export const OPEN_TOUR_DESCRIPTION_WORD = "vadkörte";

/** Its signup deadline was yesterday. */
export const CLOSED_TOUR: SeedTour = {
  slug: "e2e-lezart-tura",
  title: "E2E Lezárt túra a Mátrában",
  description: "Háromnapos gerinctúra a Mátrában - a jelentkezési határidő már lejárt.",
  price: "30000",
  difficulty: 6,
  startIn: 10,
  endIn: 12,
  registrationDeadlineIn: -1,
};

/** The word every PAGED_TOURS title starts with, and no other tour has. */
export const PAGED_TOURS_WORD = "Lapozós";

/** Twelve tours sharing a word: searching for it gives a list of exactly two pages (9 + 3). */
export const PAGED_TOURS: SeedTour[] = Array.from({ length: 12 }, (_, i) => {
  const nn = String(i + 1).padStart(2, "0");
  return {
    slug: `e2e-lapozos-tura-${nn}`,
    title: `E2E ${PAGED_TOURS_WORD} túra ${nn}`,
    description: "Egynapos könnyű séta - a túralista lapozásának tesztjéhez.",
    price: "8000",
    difficulty: 2,
    startIn: 90 + i,
    endIn: 90 + i,
    registrationDeadlineIn: 80,
  };
});

export const SEED_TOURS = [CLOSED_TOUR, ...PAGED_TOURS, OPEN_TOUR];

/** The tours a page of the list shows. */
export const TOURS_PAGE_SIZE = LIST_PAGE_SIZE;

export { isoDateIn, pageIndicatorText };

/** The public paths of the tour pages (Hungarian, unprefixed - see client/src/i18n/config.ts). */
export const TOUR_PATHS = {
  /** Redirects to the home page, which holds the tour list */
  list: "/turaink",
  tour: (slug: string) => `/turaink/${slug}`,
} as const;

/** The tour list on the home page (see support/content-list.ts). */
export const tourList = (page: Page) => contentList(page, "events");

/** Closes the "Egyelőre nincsenek meghirdetett túráink" notice over the tour list, when it is there. */
export const dismissListNotice = (page: Page) => dismissNotice(page, "events");

/** Types into the search box of the tour list and waits for the list to follow. */
export const searchTours = (page: Page, term: string) => searchList(page, "events", term);

/**
 * The tour page (app/[locale]/tours/[slug]/page.tsx, EventsSignupForm.tsx).
 * Only the visible section: while the dev server streams the page (e.g. after a reload), Next
 * parks the incoming part in a hidden container before it swaps it in, so for a moment the
 * form is there twice (see navigation.spec.ts).
 */
export function tourPage(page: Page) {
  const section = page.locator("section.signup-form").filter({ visible: true });
  const detail = (label: string) =>
    section.locator(".signup-form__details-row").filter({ has: page.locator("dt", { hasText: label }) }).locator("dd");
  return {
    section,
    title: section.locator(".signup-form__headline"),
    description: section.locator(".signup-form__description"),
    startDate: detail(hu.FORM_LABELS.startDate),
    endDate: detail(hu.FORM_LABELS.endDate),
    registrationDeadline: detail(hu.FORM_LABELS.registrationDeadline),
    price: detail(hu.FORM_LABELS.price),
    difficulty: section.locator(".signup-form__title-row .difficulty-badge__text"),
    signupButton: section.getByRole("button", { name: hu.SIGNUP_BUTTON_LABEL, exact: true }),
    signupArea: section.locator(".signup-form__signup"),
    alert: (text: string) => section.locator(".signup-form__signup").getByRole("alert").filter({ hasText: text }),
  };
}

/** The four step signup dialog (TourSignupDialog.tsx). */
export function signupDialog(page: Page) {
  const dialog = page.getByRole("dialog").filter({ hasText: hu.SIGNUP_DIALOG_TITLE_PREFIX }).filter({ has: page.locator(".MuiStepper-root") });
  return {
    dialog,
    step: (label: string) => dialog.locator(".MuiStep-root").filter({ hasText: label }),
    textbox: (label: string) => dialog.getByRole("textbox", { name: label }),
    /** The field whose label starts with `label` (required ones get a " *") */
    field: (label: string) => dialog.getByLabel(label, { exact: false }),
    date: (label: string) => dateField(dialog, label),
    select: (label: string) => dialog.getByRole("combobox", { name: label }),
    checkbox: (label: string) => dialog.getByRole("checkbox", { name: label }),
    button: (label: string) => dialog.getByRole("button", { name: label, exact: true }),
    next: dialog.getByRole("button", { name: hu.SIGNUP_NEXT_LABEL, exact: true }),
    back: dialog.getByRole("button", { name: hu.SIGNUP_BACK_LABEL, exact: true }),
    close: dialog.getByRole("button", { name: hu.SIGNUP_CLOSE_LABEL, exact: true }),
    submit: dialog.getByRole("button", { name: hu.SIGNUP_SUBMIT_LABEL, exact: true }),
    error: (text: string) => dialog.getByText(text, { exact: true }),
  };
}

/** A date picker of the dialog (CustomDatePicker.tsx): MUI X renders it as a group of spin buttons. */
function dateField(scope: Locator, label: string) {
  return scope.getByRole("group", { name: label });
}

/**
 * Types an ISO date (YYYY-MM-DD) into a date picker. The Hungarian field reads
 * "ÉÉÉÉ. HH. NN.", and each section moves on to the next one once it is full.
 * On a phone the field opens the picker dialog instead, so the text entry is switched on there.
 */
export async function fillDate(page: Page, field: Locator, iso: string) {
  const [year, month, day] = iso.split("-");
  await field.getByRole("spinbutton").first().click();
  const pickerDialog = page.getByRole("dialog").filter({ has: page.locator(".MuiPickersLayout-root") });
  if (await pickerDialog.isVisible().catch(() => false)) {
    await pickerDialog.locator(".MuiPickersToolbar-root button, .MuiPickersToolbar-root [role=button]").last().click();
    await pickerDialog.getByRole("spinbutton").first().click();
    await page.keyboard.type(`${year}${month}${day}`);
    await pickerDialog.getByRole("button", { name: /^OK$/i }).click();
    return;
  }
  await page.keyboard.type(`${year}${month}${day}`);
}

/** Picks an option of a select of the dialog (CustomSelect.tsx) by its visible label. */
export async function pickOption(page: Page, select: Locator, option: string) {
  await select.click();
  await page.getByRole("listbox").getByRole("option", { name: option, exact: true }).click();
  await expect(page.getByRole("listbox")).toHaveCount(0);
}

/** The address and name fields the signup takes over from the profile (TourSignupDialog step 1). */
export type ProfileData = {
  firstName: string;
  lastName: string;
  phone: string;
  country: string;
  city: string;
  zip: string;
  street: string;
  houseNumber: string;
};

/** A complete profile - each of its fields is needed before a tour can be signed up for. */
export function completeProfileData(): ProfileData {
  return {
    firstName: "Elek",
    lastName: `Teszt${Math.random().toString(36).slice(2, 6)}`,
    phone: "+36301234567", // the format the profile form accepts (no spaces)
    country: "HU", // stored as a code (client/src/utils/european-countries.ts)
    city: "Budapest",
    zip: "1111",
    street: "Túra utca",
    houseNumber: "12",
  };
}

/**
 * Fills in the profile of an account through the Strapi API, the way the profile form
 * does (updateUserProfileService in client/src/data/auth-service.ts).
 */
export async function fillProfile(request: APIRequestContext, { email, password }: { email: string; password: string }, profile: ProfileData) {
  const login = await request.post(`${STRAPI_URL}/api/auth/local`, { data: { identifier: email, password } });
  expect(login.ok(), await login.text()).toBe(true);
  const { jwt, user } = (await login.json()) as { jwt: string; user: { id: number } };
  const update = await request.put(`${STRAPI_URL}/api/users/${user.id}`, {
    headers: { Authorization: `Bearer ${jwt}` },
    data: profile,
  });
  expect(update.ok(), await update.text()).toBe(true);
}
