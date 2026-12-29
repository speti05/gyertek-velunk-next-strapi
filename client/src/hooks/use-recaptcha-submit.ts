import { useCallback, RefObject } from "react";
import { useRecaptchaAction } from "@/hooks/use-recaptcha-action";

/** The onSubmit handler of a form sent through useRecaptchaAction(), and whether it is under way. */
export function useRecaptchaSubmit(
  formRef: RefObject<HTMLFormElement | null>,
  formAction: (formData: FormData) => void,
  action = "form_submit"
): [handleSubmit: (e: React.FormEvent<HTMLFormElement>) => void, isPending: boolean] {
  const [submit, isPending] = useRecaptchaAction(formAction, action);

  const handleSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (formRef.current) void submit(new FormData(formRef.current));
    },
    [formRef, submit]
  );

  return [handleSubmit, isPending];
}
