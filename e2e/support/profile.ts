import { expect, type APIRequestContext, type Page } from "@playwright/test";
import type { TestUser } from "./auth";
import { STRAPI_URL } from "./servers";
import { hu } from "./site";
import type { ProfileData } from "./tours";

/** The profile page (app/[locale]/profile/page.tsx). */
export function profilePage(page: Page) {
  const main = page.locator("main.profile-page");
  const form = main.locator("form.profile-form");
  const basicData = main.locator("section.profile-panel").filter({ has: page.getByRole("heading", { name: hu.PROFILE_BASIC_DATA_SECTION, exact: true }) });
  const newsletter = main.locator("section.profile-panel").filter({ has: page.getByRole("heading", { name: hu.PROFILE_NEWSLETTER_SECTION, exact: true }) });
  const tours = main.locator("section.profile-panel").filter({ has: page.getByRole("heading", { name: hu.PROFILE_MY_TOURS_SECTION, exact: true }) });
  return {
    main,
    identity: main.locator(".profile-identity"),
    tourCount: main.locator(".profile-identity__stat-value"),
    basicData,
    field: (label: string) => form.getByLabel(label, { exact: true }),
    country: form.getByRole("combobox", { name: hu.FORM_LABELS.country }),
    save: form.getByRole("button", { name: hu.AUTH_SAVE_LABEL, exact: true }),
    alert: (text: string) => basicData.getByRole("alert").filter({ hasText: text }),
    newsletter,
    newsletterCheckbox: newsletter.getByRole("checkbox", { name: hu.PROFILE_NEWSLETTER_SUBSCRIBE_LABEL }),
    newsletterAlert: (text: string) => newsletter.getByRole("alert").filter({ hasText: text }),
    tours,
    tour: (title: string) => tours.locator(".profile-tour").filter({ hasText: title }),
  };
}

/** The value of one label/value pair in the signup details on the profile (SignupDetailsToggle.tsx). */
export function signupDetail(scope: ReturnType<Page["locator"]>, label: string) {
  return scope.locator(".profile-details__row").filter({ has: scope.page().locator("dt", { hasText: label }) }).locator("dd");
}

async function jwtOf(request: APIRequestContext, { email, password }: TestUser) {
  const login = await request.post(`${STRAPI_URL}/api/auth/local`, { data: { identifier: email, password } });
  expect(login.ok(), await login.text()).toBe(true);
  return ((await login.json()) as { jwt: string }).jwt;
}

export type SignupData = {
  wantInvoice: boolean;
  companyName: string;
  taxNumber: string;
  birthCountry: string;
  birthPlace: string;
  birthDate: string;
  documentType: string;
  documentNumber: string;
  documentIssueDate: string;
  documentExpiryDate: string;
  allergies: string;
  fbLink: string;
  companions: Record<string, string>[];
  notes: string;
};

/**
 * Signs the user up for a tour through the Strapi API, with the same payload the signup
 * dialog sends (eventsSubscribeAction in client/src/data/actions.ts) - for the tests that
 * need a signup but are not about signing up.
 */
export async function signUpForTour(request: APIRequestContext, user: TestUser, profile: ProfileData, tourSlug: string, signup: SignupData) {
  const jwt = await jwtOf(request, user);
  const events = await request.get(`${STRAPI_URL}/api/events`, {
    params: { locale: "hu", "filters[slug][$eq]": tourSlug, "fields[0]": "slug" },
  });
  expect(events.ok(), await events.text()).toBe(true);
  const [event] = ((await events.json()) as { data: { documentId: string }[] }).data;
  expect(event, `no tour with the slug ${tourSlug}`).toBeTruthy();

  const response = await request.post(`${STRAPI_URL}/api/event-signups`, {
    headers: { Authorization: `Bearer ${jwt}` },
    data: {
      data: {
        firstName: profile.firstName,
        lastName: profile.lastName,
        email: user.email,
        telephone: profile.phone,
        billingCountry: profile.country,
        billingCity: profile.city,
        billingZip: profile.zip,
        billingStreet: profile.street,
        billingHouseNumber: profile.houseNumber,
        ...signup,
        event: { connect: [event.documentId] },
      },
    },
  });
  expect(response.ok(), await response.text()).toBe(true);
}
