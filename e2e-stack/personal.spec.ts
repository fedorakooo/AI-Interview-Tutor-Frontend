import path from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { confirmEmail, createPerson, logOut, signIn, signUp } from "./support/account";
import { expectReport, expectReportWithPercent, takeInterview } from "./support/interview";
import { createScreenshots, getSetting, open, openSection, reload } from "./support/stack";

const MINUTE = 60_000;

const JOB_DESCRIPTION = `Middle Python backend developer

We build a service that takes and delivers orders of online shops.

What you will do:
- design and develop REST APIs in Python and FastAPI;
- write SQL queries and migrations for PostgreSQL and make slow queries faster;
- connect services through RabbitMQ and handle repeated and failed messages;
- cover the code with tests and help with incidents in production.

What we expect:
- at least two years with Python, asyncio and type hints;
- good knowledge of SQL, indexes and transactions;
- experience with message queues and Docker;
- the habit of writing tests with pytest.`;

async function chooseLevelAndLanguage(form: Page | Locator) {
  await form.getByRole("radio", { name: "English", exact: true }).click();
  await form.getByRole("radio", { name: "Junior", exact: true }).click();
}

async function startPythonInterview(page: Page, cvName?: string) {
  await openSection(page, "New interview");
  await chooseLevelAndLanguage(page);
  await page.getByRole("radio", { name: /^Python\b/ }).click();
  if (cvName) await page.getByRole("radio", { name: cvName }).click();
}

// The trial has three interviews, and this scenario takes all of them.
test("a person trains from the sign-up to the progress", async ({ page }) => {
  const person = createPerson("Robin");
  const cvPath = getSetting("STACK_CV_PATH");
  const cvName = path.basename(cvPath);
  const shoot = createScreenshots("personal");
  const start = page.getByRole("button", { name: "Start the interview" });

  await test.step("sign up and confirm the email", async () => {
    await open(page, "/signup");
    await shoot(page, "sign-up");
    await signUp(page, person);
    await confirmEmail(page, person);
    await expect(page.getByRole("heading", { name: "Personal workspace" })).toBeVisible();
    await shoot(page, "workspace");
  });

  await test.step("give the consent and upload a CV", async () => {
    await openSection(page, "CVs");
    const agree = page.getByRole("button", { name: "I agree to the processing of my CV" });
    await expect(agree).toBeVisible();
    await expect(page.getByLabel("Upload a CV")).toHaveCount(0);
    await shoot(page, "consent");
    await agree.click();
    await page.getByLabel("Upload a CV").setInputFiles(cvPath);
    await expect(page.getByText(cvName)).toBeVisible({ timeout: MINUTE });
    await expect(page.getByText("Ready", { exact: true })).toBeVisible({ timeout: 10 * MINUTE });
    await shoot(page, "cv-ready");
  });

  await test.step("take an interview from the catalogue with the CV", async () => {
    await startPythonInterview(page, cvName);
    await expect(page.getByText("Interviews left: 3")).toBeVisible();
    await shoot(page, "setup");
    await start.click();
    await takeInterview(page, {
      usesEverything: true,
      onStep: (step) => shoot(page, `interview-${step}`),
    });
    await expectReportWithPercent(page);
    await shoot(page, "report");
  });

  await test.step("repeat the same template and see the change", async () => {
    await startPythonInterview(page);
    await start.click();
    await takeInterview(page);
    await expectReportWithPercent(page);
    await shoot(page, "second-report");

    await openSection(page, "Progress");
    await expect(page.getByRole("img", { name: /^Results for .+ over time$/ }).first()).toBeVisible();
    await expect(page.getByText(/^(Improved|Declined|No change)$/).first()).toBeVisible();
    await shoot(page, "progress");
  });

  await test.step("take an interview from a job description", async () => {
    await openSection(page, "New interview");
    await page.getByRole("tab", { name: "Job description" }).click();
    // The form of the other tab stays on the page for a moment.
    await chooseLevelAndLanguage(page.getByRole("tabpanel", { name: "Job description" }));
    await page.getByLabel("Text of the job description").fill(JOB_DESCRIPTION);
    await page.getByRole("button", { name: "Prepare the topics" }).click();
    await expect(page.getByRole("group", { name: "Topics of the interview" })).toBeVisible({
      timeout: 5 * MINUTE,
    });
    await shoot(page, "job-topics");
    await start.click();
    await takeInterview(page);
    await expectReport(page);
    await shoot(page, "job-report");
  });

  await test.step("log out and find everything after the next sign-in", async () => {
    await logOut(page);
    await signIn(page, person);
    await openSection(page, "History");
    // The overview lists the same three interviews.
    await expect(page.getByRole("heading", { name: "History" })).toBeVisible();
    await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(3);
    await shoot(page, "history");
  });

  await test.step("a second tab takes the session from the cookie, and the log-out ends it", async () => {
    const { pathname } = new URL(page.url());
    // It has nothing but the cookie, so only a refresh by the real Core can open the page.
    const second = await page.context().newPage();
    const refresh = second.waitForResponse("**/api/auth/refresh", { timeout: MINUTE });
    await open(second, pathname);
    expect((await refresh).status(), "the refresh of the session").toBe(200);
    await expect(second.getByRole("main").getByRole("listitem")).toHaveCount(3);
    await shoot(second, "second-tab");

    await logOut(page);
    await reload(second);
    await expect(second.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await open(second, pathname);
    await expect(second).toHaveURL(/\/login\?redirect=/);
    await expect(second.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await shoot(second, "second-tab-after-log-out");
  });
});
