import { expect, type Page } from "@playwright/test";
import { createAnswers } from "./answers";
import { reload } from "./stack";

const MINUTE = 60_000;
/** One reply can take several calls of a slow model. */
const REPLY_TIMEOUT = 5 * MINUTE;
const REPORT_TIMEOUT = 15 * MINUTE;
/** The plan has fewer questions, so more turns mean an interview that does not end. */
const MAX_TURNS = 40;

const REPORT_URL = /\/interviews\/[^/]+\/report/;
/** Topics that the Python template does not require, so a skip keeps the percentage. */
const OPTIONAL_TOPIC = /asyncio|event loop|coroutine|\bGIL\b|thread|pytest|unit test|fixture|mock/i;

export interface InterviewSteps {
  /** Reload the page once, ask for one hint and skip one question. */
  usesEverything?: boolean;
  onStep?: (step: "opening" | "reloaded" | "hint" | "skipped") => Promise<void>;
}

function openConversation(page: Page) {
  const messages = page.getByRole("log", { name: "Interview conversation" }).locator(":scope > div");
  const skip = page.getByRole("button", { name: "I don't know, next" });
  const isOver = () => REPORT_URL.test(page.url());

  /** Wait until the person can answer the next question or the interview is over. */
  const waitForTurn = async (minMessages: number) => {
    await expect(async () => {
      if (isOver()) return;
      const retry = page.getByRole("button", { name: "Try again" });
      if (await retry.isVisible()) await retry.click();
      expect(await messages.count()).toBeGreaterThanOrEqual(minMessages);
      await expect(skip).toBeEnabled({ timeout: 1_000 });
    }).toPass({ timeout: REPLY_TIMEOUT, intervals: [1_000] });
    return !isOver();
  };

  const readQuestion = async () => {
    const asked = messages.filter({ has: page.getByText("Interviewer", { exact: true }) });
    return asked.last().locator("p").nth(1).innerText();
  };

  const askForHint = async () => {
    await page.getByRole("button", { name: "Hint", exact: true }).click();
    const hint = messages.last().getByText("Hint", { exact: true });
    const refusal = page.getByText(/^(There is no hint for this question|Could not prepare the hint)/);
    await expect(hint.or(refusal)).toBeVisible({ timeout: REPLY_TIMEOUT });
    await expect(skip).toBeEnabled();
    return hint.isVisible();
  };

  return { messages, skip, waitForTurn, readQuestion, askForHint };
}

/** Answer until the interview ends by itself and the page of the report opens. */
export async function takeInterview(page: Page, { usesEverything, onStep }: InterviewSteps = {}) {
  const { messages, skip, waitForTurn, readQuestion, askForHint } = openConversation(page);
  const chooseAnswer = createAnswers();
  let hasReloaded = !usesEverything;
  let hasHint = !usesEverything;
  let hasSkipped = !usesEverything;

  await expect(page).toHaveURL(/\/interviews\/[0-9a-f-]{36}$/, { timeout: 2 * MINUTE });
  let isOpen = await waitForTurn(1);
  await onStep?.("opening");

  for (let turn = 1; isOpen; turn += 1) {
    expect(turn, "the interview must end by itself").toBeLessThanOrEqual(MAX_TURNS);

    if (!hasReloaded && turn >= 2) {
      const before = await messages.allInnerTexts();
      await reload(page);
      await waitForTurn(before.length);
      expect(await messages.allInnerTexts()).toEqual(before);
      hasReloaded = true;
      await onStep?.("reloaded");
    }

    if (!hasHint && turn >= 3) {
      // The model has no hint for some questions. Then the next question gets another try.
      if (await askForHint()) {
        hasHint = true;
        await onStep?.("hint");
      }
    }

    const count = await messages.count();
    const text = await readQuestion();
    if (!hasSkipped && turn >= 4 && (turn >= 8 || OPTIONAL_TOPIC.test(text))) {
      await skip.click();
      hasSkipped = true;
      isOpen = await waitForTurn(count + 2);
      await onStep?.("skipped");
    } else {
      await page.getByLabel("Your answer").fill(chooseAnswer(text));
      await page.getByRole("button", { name: "Send", exact: true }).click();
      isOpen = await waitForTurn(count + 2);
    }
  }

  expect(
    { hasReloaded, hasHint, hasSkipped },
    "the interview was long enough for every step",
  ).toEqual({ hasReloaded: true, hasHint: true, hasSkipped: true });
}

const PERCENT = /^\d{1,3}%$/;
const PARTIAL = "There is no overall percentage: the report is partial";

export async function expectReportWithPercent(page: Page) {
  await expect(page.getByText("Overall result")).toBeVisible({ timeout: REPORT_TIMEOUT });
  await expect(page.getByText(PERCENT).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Results by topic" })).toBeVisible();
}

/** The topics of a job description come from the model, so its report can also be partial. */
export async function expectReport(page: Page) {
  await expect(page.getByText("Overall result")).toBeVisible({ timeout: REPORT_TIMEOUT });
  await expect(page.getByText(PERCENT).or(page.getByText(PARTIAL)).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Results by topic" })).toBeVisible();
}
