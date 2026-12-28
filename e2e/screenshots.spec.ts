import path from "node:path";
import { en } from "../src/lib/i18n/messages/en";
import { ru } from "../src/lib/i18n/messages/ru";
import { BASE_URL, PERSONAL, SESSION, TEAM } from "./support/backend";
import { ROBIN, SAM } from "./support/organization";
import { expect as baseExpect, test } from "./support/test";

/** A folder for the pictures of the main screens. People look at them, so an ordinary local run does not make them. */
const FOLDER = process.env.E2E_SCREENSHOTS;

const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 375, height: 812 },
};

// The development server compiles a page when it is first opened, which can take longer than the usual 5 seconds.
const expect = baseExpect.configure({ timeout: 30_000 });

test.skip(!FOLDER, "E2E_SCREENSHOTS names no folder");

for (const [locale, texts] of [
  ["en", en],
  ["ru", ru],
] as const) {
  for (const [device, viewport] of Object.entries(VIEWPORTS)) {
    test(`main screens, ${locale}, ${device}`, async ({ page, context, backend }) => {
      test.setTimeout(180_000);
      await page.setViewportSize(viewport);
      await context.addCookies([{ name: "ait_locale", value: locale, url: BASE_URL }]);
      backend.person = SAM;
      backend.cvUploads = 1;
      backend.hasConsent = true;
      const { organization } = backend;
      organization.invitations = [
        { id: "invitation", token: "secret", email: "kim@example.com", role: "member" },
      ];
      organization.answer(
        "POST",
        "/training-templates/from-text",
        { text: "Backend team", level: "middle", language: locale },
        SAM,
      );

      const shoot = async (name: string) => {
        await expect(page.getByText(texts["common.loading"])).toHaveCount(0);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${name} scrolls sideways`).toBe(0);
        // A pointer that stays where the last click was opens the tooltip of a chart.
        await page.mouse.move(0, 0);
        await page.screenshot({
          path: path.join(FOLDER ?? "", `${name}-${locale}-${device}.png`),
          fullPage: true,
          animations: "disabled",
          // The button of the development server covers parts of the page.
          style: "nextjs-portal { display: none }",
        });
      };
      const open = async (address: string, name: string) => {
        await page.goto(address);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await page.waitForLoadState("networkidle");
        await shoot(name);
      };

      await open("/", "landing");
      await open("/pricing", "pricing");
      await open("/signup", "signup");
      await open("/login", "login");

      await backend.signIn();
      await page.goto(`/w/${PERSONAL}/interviews/new`);
      await page.getByRole("radio", { name: /Python backend/ }).click();
      await expect(page.getByRole("radio", { name: "resume.pdf" })).toBeVisible();
      await shoot("setup");

      await page.getByRole("button", { name: texts["setup.start"] }).click();
      const log = page.getByRole("log");
      await expect(log.getByText("Tell me about yourself")).toBeVisible();
      await page.getByLabel(texts["interview.answer"]).fill("I write services in Python.");
      await page.getByRole("button", { name: texts["interview.send"] }).click();
      await expect(log.getByText("What is a deadlock?")).toBeVisible();
      await page.getByRole("button", { name: texts["interview.hint"] }).click();
      await expect(log.getByText("Think about two locks")).toBeVisible();
      await shoot("interview");

      await page.getByRole("button", { name: texts["interview.skip"] }).click();
      await expect(page.getByText("72%", { exact: true })).toBeVisible();
      await expect(page.getByRole("link", { name: /About indexes/ })).toBeVisible();
      await shoot("report");
      await open(`/w/${PERSONAL}`, "overview");
      await open(`/w/${PERSONAL}/interviews`, "history");
      backend.isPartial = true;
      await open(`/w/${PERSONAL}/interviews/${SESSION}/report`, "partial-report");

      await page.goto(`/w/${PERSONAL}/progress`);
      await expect(page.getByRole("img", { name: /SQL/ }).locator("circle")).not.toHaveCount(0);
      await shoot("progress");

      await open(`/w/${PERSONAL}/cvs`, "cvs");
      await open(`/w/${PERSONAL}/plan`, "plan");
      await open(`/w/${TEAM}/plan`, "team-plan");
      await open(`/w/${TEAM}/members`, "members");
      await expect(page.getByText(ROBIN.email)).toBeVisible();
      await open(`/w/${TEAM}/templates`, "templates");
      await open("/profile", "profile");
    });
  }
}
