import type { Page } from "@playwright/test";
import { BASE_URL, PERSONAL, TEAM, UNLIMITED } from "./support/backend";
import { FakeLearning } from "./support/learning";
import { SAM } from "./support/organization";
import { expect, test } from "./support/test";

const LANGUAGES = {
  en: {
    usage: "Usage",
    noLimit: /There is no limit/,
    interviews: "Interviews used",
    people: "Members and pending invitations: 2",
    invite: "Send the invitation",
    create: "Create the quiz",
    organization: "Create the organization",
    exists: /for one organization, and it already exists/,
    forbidden: /\bplans?\b|\btrial\b|\bpro\b|interviews? left|quizzes left|seats taken|\bpacks?\b/i,
  },
  ru: {
    usage: "Использование",
    noLimit: /Ограничений нет/,
    interviews: "Использовано интервью",
    people: "Участники и ожидающие приглашения: 2",
    invite: "Отправить приглашение",
    create: "Создать квиз",
    organization: "Создать организацию",
    exists: /рассчитана на одну организацию, и она уже создана/,
    forbidden: /тариф|пробн|\bpro\b|осталось|занято мест|пакет|лимит/i,
  },
} as const;

for (const locale of ["en", "ru"] as const) {
  const texts = LANGUAGES[locale];

  /** Nothing about money and no technical number, in the menu too. */
  const checkPage = async (page: Page) => {
    const text = await page.locator("body").innerText();
    expect(text).not.toMatch(texts.forbidden);
    expect(text.replace(/\D/g, "")).not.toContain(String(UNLIMITED));
    await expect(page.locator('a[href*="/pricing"]')).toHaveCount(0);
  };

  test.describe(`a self-hosted installation, ${locale}`, () => {
    test.beforeEach(async ({ backend, context }) => {
      await context.addCookies([{ name: "ait_locale", value: locale, url: BASE_URL }]);
      backend.isSelfHosted = true;
      backend.learning = new FakeLearning();
      backend.learning.quizLimit = UNLIMITED;
      backend.learning.usedQuizzes = 7;
      backend.usedInterviews = 41;
      backend.person = SAM;
      await backend.signIn();
    });

    test("shows the usage and no plan anywhere", async ({ page, backend }) => {
      for (const id of [PERSONAL, TEAM]) {
        const home = `/w/${id}`;
        await page.goto(home);
        await expect(page.getByRole("link", { name: texts.usage, exact: true })).toBeVisible();
        await expect(page.getByText(texts.noLimit)).toBeVisible();
        await checkPage(page);

        await page.goto(`${home}/plan?payment=success`);
        await expect(page.getByRole("heading", { name: texts.usage, level: 1 })).toBeVisible();
        await expect(page.getByText(texts.interviews)).toBeVisible();
        await checkPage(page);

        await page.goto(`${home}/interviews/new`);
        await expect(page.getByRole("radio", { name: /Python backend/ })).toBeVisible();
        await checkPage(page);

        await page.goto(`${home}/quizzes`);
        await expect(page.getByRole("button", { name: texts.create })).toBeVisible();
        await checkPage(page);
      }
      const asked = backend.requests.map(({ path }) => path);
      expect(asked.filter((path) => /billing\/(?!entitlements)|plan-requests/.test(path))).toEqual(
        [],
      );
    });

    test("invites without counting free seats", async ({ page }) => {
      await page.goto(`/w/${TEAM}/members`);
      await expect(page.getByText(texts.people)).toBeVisible();
      await expect(page.getByRole("button", { name: texts.invite })).toBeEnabled();
      await checkPage(page);
      await page.goto(`/w/${TEAM}/settings`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await checkPage(page);
    });

    test("explains why there is no second organization", async ({ page }) => {
      await page.goto("/organizations/new");
      await page.locator("#organization-name").fill("Second");
      await page.getByRole("button", { name: texts.organization }).click();
      await expect(page.getByText(texts.exists)).toBeVisible();
    });
  });
}
