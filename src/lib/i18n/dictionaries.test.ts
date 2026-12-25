import { describe, expect, it } from "vitest";
import { translate } from "./dictionaries";
import { en } from "./messages/en";
import { ru } from "./messages/ru";

const params = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe("dictionaries", () => {
  it.each(Object.keys(en) as (keyof typeof en)[])("%s has the same parameters", (key) => {
    expect(params(ru[key])).toEqual(params(en[key]));
  });

  it("promise neither a free plan, nor unlimited interviews, nor a price", () => {
    const text = [...Object.values(en), ...Object.values(ru)].join("\n");
    expect(text).not.toMatch(/\bfree plan|unlimited|бесплатн|безлимит|[$€₽]/i);
  });

  it("does not repeat the full stop after a value that ends with one", () => {
    expect(translate("ru", "pay.graceBody", { date: "8 янв. 2027 г." })).not.toContain("..");
    expect(translate("en", "pay.graceBody", { date: "Jan 8, 2027" })).toContain("Jan 8, 2027. ");
  });

  it("fills the parameters in", () => {
    expect(translate("ru", "setup.left", { remaining: 2 })).toBe("Осталось интервью: 2");
  });
});
