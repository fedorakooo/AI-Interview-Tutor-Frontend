import { en } from "@/lib/i18n/messages/en";
import { ru } from "@/lib/i18n/messages/ru";

export type Locale = "en" | "ru";
export type TranslationKey = keyof typeof en;
export type TranslationParams = Record<string, string | number>;
export type Translate = (key: TranslationKey, params?: TranslationParams) => string;

export const LOCALES: Locale[] = ["en", "ru"];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "ait_locale";
export const LOCALE_STORAGE_KEY = "ait_locale";

const dictionaries: Record<Locale, Record<TranslationKey, string>> = { en, ru };

export function isLocale(value: string | null | undefined): value is Locale {
  return value === "en" || value === "ru";
}

export function isTranslationKey(key: string): key is TranslationKey {
  return Object.hasOwn(en, key);
}

export function translate(
  locale: Locale,
  key: TranslationKey,
  params: TranslationParams = {},
): string {
  return dictionaries[locale][key].replace(
    /\{(\w+)\}(\.?)/g,
    (match, name: string, stop: string) => {
      if (!(name in params)) return match;
      const value = String(params[name]);
      // A Russian date already ends with a full stop: "1 янв. 2027 г."
      return value.endsWith(".") ? value : value + stop;
    },
  );
}
