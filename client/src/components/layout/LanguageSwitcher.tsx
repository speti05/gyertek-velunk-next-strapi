"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter, usePathname } from "next/navigation";
import { LOCALES, isEntryPath, switchLocalePath, type Locale } from "@/i18n/config";
import { useLocale, useTexts } from "@/context/locale-context";
import { usePageAlternates } from "@/context/page-alternates-context";
import InlineSpinner from "../custom-ui-components/custom-circular-progress/inline-spinner";
import CustomIcon from "../custom-ui-components/custom-icon/custom-icon";
import CustomFlag from "../custom-ui-components/custom-flag/custom-flag";
import CustomTooltip from "../custom-ui-components/custom-tooltip/custom-tooltip";
import { CustomMenu, CustomMenuItem } from "../custom-ui-components/custom-menu/custom-menu";
import CustomRadioGroup from "../custom-ui-components/custom-radio/custom-radio";

interface LanguageSwitcherProps {
  onNavigate?: () => void;
  /**
   * How the choice is offered. "menu" is the compact trigger + dropdown used in the
   * header's utility bar; "radio" is the expanded group used inside the mobile menu
   * panel, where there is room to show every language at once and no second layer of
   * overlay is wanted on top of the panel.
   */
  variant?: "menu" | "radio";
}

export function LanguageSwitcher({
  onNavigate,
  variant = "menu",
}: Readonly<LanguageSwitcherProps>) {
  const { LANGUAGE_NAMES, LANGUAGE_SHORT_NAMES, LANGUAGE_SWITCHER_LABEL } = useTexts();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const activeLocale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  // Set by the pages that show one Strapi entry (<SetPageAlternates>); elsewhere the current
  // path is reused with only its section translated
  const alternates = usePageAlternates();
  // A language picked before the page has told its alternates, and the page it was picked on
  const pending = useRef<{ locale: Locale; pathname: string } | null>(null);

  // The language being switched to, and the page it was picked on
  const [picked, setPicked] = useState<{ locale: Locale; pathname: string } | null>(null);
  const [isNavigating, startNavigation] = useTransition();
  const isWaitingForAlternates =
    picked?.pathname === pathname && !alternates && isEntryPath(pathname);
  const loadingLocale = isNavigating || isWaitingForAlternates ? picked?.locale : undefined;

  // Moved on to another page: coming back to the first one must not look like waiting again
  if (picked && !isNavigating && picked.pathname !== pathname) setPicked(null);

  const switchTo = useCallback(
    (locale: Locale) => {
      // A full navigation rather than a soft push: the locale changes the whole tree,
      // including the <html lang> attribute rendered by the layout.
      startNavigation(() => {
        router.push(alternates?.[locale] ?? switchLocalePath(pathname, locale));
        router.refresh();
        // Part of the transition: the mobile panel only closes once the new page is there
        onNavigate?.();
      });
    },
    [alternates, onNavigate, pathname, router]
  );

  useEffect(() => {
    if (!pending.current) return;
    const { locale, pathname: pickedOn } = pending.current;
    if (pickedOn !== pathname) {
      // The visitor has moved on to another page in the meantime
      pending.current = null;
    } else if (alternates) {
      pending.current = null;
      switchTo(locale);
    }
  }, [alternates, pathname, switchTo]);

  const select = (locale: Locale) => {
    setAnchorEl(null);
    if (locale === activeLocale) {
      pending.current = null;
      setPicked(null);
      onNavigate?.();
      return;
    }
    setPicked({ locale, pathname });
    if (!alternates && isEntryPath(pathname)) {
      // The header is clickable before the content is: guessing the URL now would lead to a
      // 404, as the slug differs per language. The effect above switches once it is known.
      pending.current = { locale, pathname };
    } else {
      switchTo(locale);
    }
  };

  if (variant === "radio") {
    return (
      <div className="language-switcher language-switcher--radio">
        <CustomRadioGroup
          name="header-locale"
          reserveHelperSpace={false}
          label={LANGUAGE_SWITCHER_LABEL}
          value={activeLocale}
          onChange={(value) => select(value as Locale)}
          options={LOCALES.map((locale) => ({
            value: locale,
            label: LANGUAGE_NAMES[locale],
            icon:
              locale === loadingLocale ? (
                <InlineSpinner />
              ) : (
                <CustomFlag locale={locale} className="language-switcher__flag" />
              ),
          }))}
        />
      </div>
    );
  }

  return (
    <div className="language-switcher language-switcher--menu">
      <CustomTooltip title={LANGUAGE_SWITCHER_LABEL} placement="bottom">
        <button
          type="button"
          className="language-switcher__trigger"
          onClick={(event) => setAnchorEl(event.currentTarget)}
          aria-label={LANGUAGE_SWITCHER_LABEL}
          aria-haspopup="menu"
          aria-expanded={Boolean(anchorEl)}
          aria-busy={Boolean(loadingLocale) || undefined}
          suppressHydrationWarning
        >
          <CustomFlag locale={activeLocale} className="language-switcher__flag" />
          <span className="language-switcher__current">{LANGUAGE_SHORT_NAMES[activeLocale]}</span>
          {loadingLocale ? <InlineSpinner /> : <CustomIcon name="expandMore" fontSize="inherit" />}
        </button>
      </CustomTooltip>

      <CustomMenu
        color="primary"
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        {LOCALES.map((locale) => (
          <CustomMenuItem
            key={locale}
            className="language-switcher__option"
            selected={locale === activeLocale}
            onClick={() => select(locale)}
            lang={locale}
          >
            <span className="language-switcher__option-inner">
              <CustomFlag locale={locale} className="language-switcher__flag" />
              <span>{LANGUAGE_NAMES[locale]}</span>
            </span>
          </CustomMenuItem>
        ))}
      </CustomMenu>
    </div>
  );
}
