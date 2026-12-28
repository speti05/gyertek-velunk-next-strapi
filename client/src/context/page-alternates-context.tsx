"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { LOCALES, Route, toPublicPath, type Locale } from "@/i18n/config";

/** Public href per locale of the page currently shown. */
export type PageAlternates = Partial<Record<Locale, string>>;

/** The slug of a Strapi entry in its other languages (`localizations`, see data/loaders.ts). */
export interface Localization {
  slug: string;
  locale: string;
}

const AlternatesContext = createContext<PageAlternates | null>(null);
const SetAlternatesContext = createContext<(alternates: PageAlternates | null) => void>(() => {});

/**
 * Lets a page tell the language switcher where its translations are: the switcher sits in
 * the header, which the layout renders, so a page cannot pass it props.
 */
export function PageAlternatesProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [alternates, setAlternates] = useState<PageAlternates | null>(null);
  return (
    <SetAlternatesContext.Provider value={setAlternates}>
      <AlternatesContext.Provider value={alternates}>{children}</AlternatesContext.Provider>
    </SetAlternatesContext.Provider>
  );
}

/**
 * Null on pages that show no single entry - switchLocalePath() is enough there - and on an
 * entry's page (isEntryPath()) until its content has loaded and hydrated, which happens after
 * the header is already clickable (app/[locale]/loading.tsx is a Suspense boundary).
 */
export function usePageAlternates(): PageAlternates | null {
  return useContext(AlternatesContext);
}

/**
 * For the error pages: tells the language switcher that no translations are coming, so it
 * does not wait for them on the URL of an entry that does not exist. Renders nothing.
 */
export function SetNoPageAlternates() {
  const setAlternates = useContext(SetAlternatesContext);

  useEffect(() => {
    setAlternates({});
    return () => setAlternates(null);
  }, [setAlternates]);

  return null;
}

interface SetPageAlternatesProps {
  /** The section the entry is under (Route.Tours...); leave it out for a content page such as the terms. */
  section?: Route;
  localizations?: Localization[];
}

/**
 * Every page showing one Strapi entry renders this, because the slug differs per locale and
 * cannot be derived from the URL. A language the entry has no translation in leads to the
 * list of its section, or to the home page for a content page. Renders nothing.
 */
export function SetPageAlternates({ section = Route.Home, localizations }: Readonly<SetPageAlternatesProps>) {
  const setAlternates = useContext(SetAlternatesContext);

  useEffect(() => {
    const alternates: PageAlternates = {};
    for (const locale of LOCALES) {
      const slug = localizations?.find((entry) => entry.locale === locale)?.slug;
      const base = section === Route.Home ? "" : section;
      alternates[locale] = toPublicPath(slug ? `${base}/${slug}` : section, locale);
    }
    setAlternates(alternates);
    return () => setAlternates(null);
  }, [section, localizations, setAlternates]);

  return null;
}
