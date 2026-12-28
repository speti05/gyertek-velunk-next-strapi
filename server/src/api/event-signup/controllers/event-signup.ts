/**
 * event-signup controller
 */

// src/api/event-signup/controllers/event-signup.ts
import { factories } from "@strapi/strapi";
import { sendSignupEmails } from "../../../lib/email/event-signup";
import { readRequestLocale } from "../../../i18n/get-strapi-texts";

export default factories.createCoreController("api::event-signup.event-signup", ({ strapi }) => ({
  async find(ctx) {
    const userId = ctx.state.user?.id;
    if (!userId) {
      return ctx.unauthorized();
    }

    const locale = readRequestLocale(ctx);

    const entries = await strapi.db.query("api::event-signup.event-signup").findMany({
      where: { user: { id: userId } },
      populate: {
        event: {
          select: ["title", "startDate", "price", "slug", "documentId", "locale"],
          populate: {
            image: { select: ["url", "alternativeText"] },
          },
        },
      },
    });

    // The event relation always loads the Hungarian version of the tour (see create below),
    // so the texts and the slug are replaced with those of the visitor's language. A tour
    // that has no translation stays Hungarian; its `locale` tells the client where to link.
    const documentIds = entries.flatMap(({ event }) => (event ? [event.documentId] : []));
    const translations = documentIds.length
      ? await strapi.documents("api::event.event").findMany({
          filters: { documentId: { $in: documentIds } },
          locale,
          status: "published",
          fields: ["title", "startDate", "price", "slug", "locale"],
        })
      : [];
    const translationById = new Map(translations.map((event) => [event.documentId, event]));

    return {
      data: entries.map((entry) => {
        const translation = entry.event && translationById.get(entry.event.documentId);
        if (!translation) return entry;
        const { title, startDate, price, slug, locale } = translation;
        return { ...entry, event: { ...entry.event, title, startDate, price, slug, locale } };
      }),
    };
  },

  async create(ctx) {
    const locale = readRequestLocale(ctx);
    // Populate the event relation to include event details in the response
    ctx.query = { ...ctx.query, populate: ["event"] };
    // Let Strapi handle the DB save as normal
    const response = await super.create(ctx);

    // Grab the data that was just saved, including the populated event
    const {
      email, firstName, lastName, event, telephone,
      billingCountry, billingCity, billingZip, billingStreet, billingHouseNumber,
      wantInvoice, companyName, taxNumber,
      birthCountry, birthPlace, birthDate,
      documentType, documentNumber, documentIssueDate, documentExpiryDate,
      allergies, fbLink, companions, notes,
    } = response.data;

    // A signup is not localized, so its event relation always loads the Hungarian version of
    // the tour. The visitor's e-mail names the tour the way it was shown on the site,
    // the admin notification keeps the Hungarian title.
    const localizedEvent = event?.documentId
      ? await strapi.documents("api::event.event").findOne({
          documentId: event.documentId,
          locale,
          status: "published",
          fields: ["title", "price"],
        })
      : null;
    const adminEventName = event?.title || "Unknown Event";
    const eventName = localizedEvent?.title || adminEventName;

    // Send emails — non-blocking, won't affect the API response
    sendSignupEmails({
      userEmail: email, firstName, lastName, eventName, adminEventName, telephone,
      eventPrice: localizedEvent?.price ?? event?.price,
      billingCountry, billingCity, billingZip, billingStreet, billingHouseNumber,
      wantInvoice, companyName, taxNumber,
      birthCountry, birthPlace, birthDate,
      documentType, documentNumber, documentIssueDate, documentExpiryDate,
      allergies, fbLink, companions, notes,
    }, locale).catch((err) =>
      console.error("Email sending failed:", err)
    );

    // Return the original Strapi response untouched
    return response;
  },
}));
