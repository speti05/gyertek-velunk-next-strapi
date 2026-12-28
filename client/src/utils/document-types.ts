import type { Texts } from "@/i18n/texts";

/** The travel documents offered at signup. The stored value is the code, never the label. */
const LABEL_KEYS = {
  passport: "SIGNUP_DOCUMENT_TYPE_PASSPORT",
  id_card: "SIGNUP_DOCUMENT_TYPE_ID_CARD",
  student_card: "SIGNUP_DOCUMENT_TYPE_STUDENT_CARD",
} as const satisfies Record<string, keyof Texts>;

export type DocumentType = keyof typeof LABEL_KEYS;

export function getDocumentTypeOptions(texts: Texts): { value: DocumentType; name: string }[] {
  return (Object.keys(LABEL_KEYS) as DocumentType[]).map((value) => ({
    value,
    name: texts[LABEL_KEYS[value]],
  }));
}

/** The visible name of a stored document type; an unknown value is returned as it is. */
export function getDocumentTypeName(stored: string | null | undefined, texts: Texts): string {
  if (!stored) return "";
  return Object.hasOwn(LABEL_KEYS, stored) ? texts[LABEL_KEYS[stored as DocumentType]] : stored;
}
