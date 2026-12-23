/** The words that the server stores for a skipped question, so the live screen and a reloaded one look the same. */
const SKIP_TEXTS: Record<string, string> = {
  en: "I don't know, next question",
  ru: "Не знаю, дальше",
};

export function skipText(language: string | undefined): string {
  return SKIP_TEXTS[language?.slice(0, 2) ?? "en"] ?? "I don't know, next question";
}
