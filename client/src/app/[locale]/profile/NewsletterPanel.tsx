"use client";

import { useTexts } from "@/context/locale-context";

import { startTransition, useActionState } from "react";
import { useFlashMessage } from "@/hooks/use-flash-message";
import { toggleNewsletterSubscriptionAction } from "@/data/auth-actions";
import { CustomCheckbox } from "@/components/custom-ui-components/custom-checkbox/custom-checkbox";
import { CustomAlertMessage } from "@/components/custom-ui-components/custom-alert/custom-alert-message";

interface NewsletterPanelProps {
  isNewsletterSubscribed: boolean;
}

/**
 * The subscription is a single switch that saves itself, so it sits beside the identity
 * card in the sidebar rather than in the profile form, whose fields are only written on
 * an explicit save.
 *
 * The action is dispatched directly, not through `<form action>`: React resets such a form
 * once its action finished, which puts the checkbox back to the `checked` attribute it was
 * first rendered with - so after unsubscribing it showed as ticked again (production build).
 */
export function NewsletterPanel({ isNewsletterSubscribed }: NewsletterPanelProps) {
  const { PROFILE_NEWSLETTER_SECTION, PROFILE_NEWSLETTER_SUBSCRIBE_LABEL, PROFILE_NEWSLETTER_HINT } =
    useTexts();
  const [newsletterState, newsletterAction, isPending] = useActionState(toggleNewsletterSubscriptionAction, {
    subscribed: isNewsletterSubscribed,
    errorMessage: null,
    successMessage: null,
  });
  const newsletterSuccessMsg = useFlashMessage(newsletterState);

  const toggle = () => {
    if (isPending) return;
    const formData = new FormData();
    formData.set("subscribe", newsletterState.subscribed ? "false" : "true");
    startTransition(() => newsletterAction(formData));
  };

  return (
    <section className="profile-panel profile-panel--compact">
      <h2 className="profile-panel__title">{PROFILE_NEWSLETTER_SECTION}</h2>
      <p className="profile-panel__subtitle">{PROFILE_NEWSLETTER_HINT}</p>
      <div className="profile-panel__body">
        <CustomCheckbox
          label={PROFILE_NEWSLETTER_SUBSCRIBE_LABEL}
          checked={newsletterState.subscribed}
          size="large"
          loading={isPending}
          onChange={toggle}
        />
        <CustomAlertMessage
          errorMessage={newsletterState.errorMessage}
          successMessage={newsletterSuccessMsg}
        />
      </div>
    </section>
  );
}
