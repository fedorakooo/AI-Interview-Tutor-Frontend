import { AppError } from "@/lib/api/client";
import { isTranslationKey, type Translate, type TranslationKey } from "@/lib/i18n/dictionaries";

/** The text for a person. The Backend writes its own texts only in English, so a known code wins. */
export function errorMessage(
  error: unknown,
  t: Translate,
  /** Texts for the codes that mean something more exact on this screen. */
  texts: Partial<Record<string, TranslationKey>> = {},
): string {
  if (!(error instanceof AppError)) return t("error.unknown");
  const text = error.errorCode && texts[error.errorCode];
  if (text) return t(text);
  const key = `error.${error.errorCode}`;
  if (isTranslationKey(key)) return t(key);
  if (error.status === 429) return t("error.tooManyRequests");
  if (error.status >= 500) return t("error.unknown");
  return error.message;
}
