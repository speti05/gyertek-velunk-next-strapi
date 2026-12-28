"use server";

import { getTexts } from "@/i18n/texts";
import { getRequestLocale } from "@/data/locale";

import type { EventProps } from "@/types";
import { ContentList } from "@/components/ContentList";
import { getContentBySlug } from "@/data/loaders";
import { notFound } from "next/navigation";
import { EventSignupForm } from "@/components/EventsSignupForm";
import { SetPageAlternates } from "@/context/page-alternates-context";
import { Route } from "@/i18n/config";
import { BlockRenderer } from "@/components/BlockRenderer";
import { EventCard } from "@/components/EventCard";
import { cookies } from "next/headers";
import { getUserProfileService } from "@/data/auth-service";
import { AUTH_COOKIE } from "@/data/auth-guard";
import { getUserEventSignupsLoader } from "@/data/loaders";
import { ContentListHeadline } from "@/components/ContentListHeadline";

async function loader(slug: string) {
  const { data } = await getContentBySlug(slug, "/api/events");
  const event = data[0];
  if (!event) throw notFound();
  return { event: event as EventProps, blocks: event?.blocks };
}

interface ParamsProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string; query?: string }>;
}

export default async function SingleEventRoute({ params, searchParams }: ParamsProps) {
  const { TOUR_SIGNUP_HEADLINE, FEATURED_EVENTS_LABEL } = getTexts(await getRequestLocale());
  const slug = (await params).slug;
  const { event, blocks } = await loader(slug);

  const cookieStore = await cookies();
  const jwt = cookieStore.get(AUTH_COOKIE)?.value ?? null;
  const userProfile = jwt ? await getUserProfileService(jwt) : null;

  let alreadySignedUp = false;
  if (userProfile && jwt) {
    const signups = await getUserEventSignupsLoader(jwt);
    alreadySignedUp = signups.some((s) => s.event?.documentId === event.documentId);
  }

  return (
    <>
      <SetPageAlternates section={Route.Tours} localizations={event.localizations} />
      <div className="container">
        <ContentListHeadline headline={TOUR_SIGNUP_HEADLINE} isMain={true} />
        <div className="event-page">
          <EventSignupForm
            blocksContent={<BlockRenderer blocks={blocks} />}
            eventId={event.documentId}
            eventTitle={event.title}
            description={event.description}
            startDate={event.startDate}
            endDate={event.endDate}
            registrationDeadline={event.registrationDeadline}
            price={event.price}
            difficulty={event.difficulty}
            image={{ url: event?.image?.url, alt: event?.image?.alternativeText || "Event image" }}
            userProfile={userProfile}
            alreadySignedUp={alreadySignedUp}
          />
        </div>

        <ContentList
          contentCollectionType="events"
          searchParams={await searchParams}
          headline={FEATURED_EVENTS_LABEL}
          component={EventCard}
          featured={true}
        />
      </div>
    </>
  );
}
