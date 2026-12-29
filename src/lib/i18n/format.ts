import type { Locale } from "./dictionaries";

/** Russian dates end with "2026 г.". A narrow column must not put these two characters on a line of their own. */
function keepYear(date: string): string {
  return date.replace(" г.", "\u00a0г.");
}

export function formatDate(value: string, locale: Locale): string {
  return keepYear(
    new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(value)),
  );
}

export function formatDateTime(value: string, locale: Locale): string {
  return keepYear(
    new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(
      new Date(value),
    ),
  );
}
