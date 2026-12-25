import { PERSONAL, SESSION, TEAM } from "./support/backend";
import { FakeLearning, QUIZ } from "./support/learning";
import { expect, test } from "./support/test";

const HOME = `/w/${PERSONAL}`;

test("the sections stay hidden while the Backend does not have them", async ({ page, backend }) => {
  await backend.signIn();
  await page.goto(`${HOME}/interviews/new?source=adaptive`);
  await expect(page.getByRole("radio", { name: /Python backend/ })).toBeVisible();
  await expect(page.getByRole("tab", { name: "My gaps" })).toHaveCount(0);
  const menu = page.getByRole("navigation", { name: "Navigation" });
  await expect(menu.getByRole("link", { name: "Progress" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Quizzes" })).toHaveCount(0);
  await expect(menu.getByRole("link", { name: "Knowledge" })).toHaveCount(0);
  await page.goto(`${HOME}/knowledge`);
  await expect(page.getByText("This section is not available yet.")).toBeVisible();
});

test.describe("with the new Backend", () => {
  test.beforeEach(async ({ backend }) => {
    backend.learning = new FakeLearning();
    await backend.signIn();
  });

  test("the profile leads to an adaptive interview with its reasons", async ({ page, backend }) => {
    await page.goto(HOME);
    await page.getByRole("link", { name: "Knowledge" }).click();
    const card = page.getByRole("listitem").filter({ hasText: "Message queues" });
    await expect(card.getByText("Check again")).toBeVisible();
    await expect(card.getByText(/The result is old/)).toBeVisible();
    await card.getByText("Interviews behind this result: 1").click();
    await expect(card.getByRole("link", { name: /Queues/ })).toBeVisible();

    await page.getByRole("link", { name: "See the topics" }).click();
    await expect(page.getByText(/last result was weak: 30 out of 100/)).toBeVisible();
    await page.getByRole("radio", { name: "Senior" }).click();
    await page.getByRole("button", { name: "Prepare the interview" }).click();
    await expect(page.getByRole("heading", { name: "Why these topics" })).toBeVisible();
    expect(backend.bodyOf("POST", "/adaptive-interview")).toEqual({
      level: "senior",
      language: "en",
    });
    await page.getByRole("checkbox", { name: "Testing" }).click();
    await page.getByRole("button", { name: "Start the interview" }).click();
    await expect(page).toHaveURL(`${HOME}/interviews/${SESSION}`);
    expect(backend.bodyOf("POST", "/interview-session")).toEqual({
      topic_ids: ["indexes", "queues"],
      cv_id: null,
    });

    await page.getByRole("button", { name: "End the interview" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "End the interview" }).click();
    await expect(page).toHaveURL(`${HOME}/interviews/${SESSION}/report`);
    await expect(page.getByRole("heading", { name: "Why these topics" })).toBeVisible();
    await page.getByRole("link", { name: "Practise in a quiz" }).click();
    await expect(page.getByRole("radio", { name: "SQL", exact: true })).toBeChecked();
  });

  test("without gaps an ordinary training is one click away", async ({ page, backend }) => {
    backend.learning!.refusal = "no_gaps";
    await page.goto(`${HOME}/interviews/new?source=adaptive`);
    await expect(page.getByRole("heading", { name: "There are no gaps to work on" })).toBeVisible();
    await page.getByRole("button", { name: "Choose an ordinary training" }).click();
    await expect(page.getByRole("radio", { name: /Python backend/ })).toBeVisible();
  });

  test("a quiz goes from a weak topic to a new interview", async ({ page, backend }) => {
    const learning = backend.learning!;
    learning.isQuizReady = false;
    learning.isCheckReady = false;
    await page.goto(`${HOME}/quizzes`);
    await expect(page.getByText("Quizzes left in this period: 3 of 3")).toBeVisible();
    await expect(page.getByText(/does not change the results/)).toBeVisible();
    await page.getByRole("button", { name: "Create the quiz" }).click();
    await expect(page).toHaveURL(`${HOME}/quizzes/${QUIZ}`);
    await expect(page.getByRole("heading", { name: "We are writing the questions" })).toBeVisible();
    expect(backend.bodyOf("POST", "/quizzes")).toEqual({
      topic: { session_id: SESSION, topic_id: "indexes" },
      level: "middle",
      language: "en",
      question_count: 5,
    });

    learning.isQuizReady = true;
    await page.getByRole("radio", { name: "B-tree" }).click();
    await page.getByRole("button", { name: "Send the answer" }).click();
    await expect(page.getByText("A B-tree keeps the keys in order.")).toBeVisible();
    await page.getByRole("button", { name: "Next question" }).click();

    await page.getByRole("checkbox", { name: "An index on the filter" }).click();
    await page.getByRole("button", { name: "Send the answer" }).click();
    await expect(page.getByText("Both read less data.")).toBeVisible();
    await page.getByRole("button", { name: "Next question" }).click();

    await page.getByLabel("Your answer").fill("Disk space");
    await page.getByRole("button", { name: "Send the answer" }).click();
    await expect(page.getByText(/We are checking your answer/)).toBeVisible();
    await page.getByRole("button", { name: "Next question" }).click();

    await page.getByRole("button", { name: "Show the answer" }).click();
    await expect(page.getByText("It holds every column that the query needs.")).toBeVisible();
    await page.getByRole("button", { name: "I remembered", exact: true }).click();
    await expect(page.getByText(/This card comes back on Dec 4, 2026/)).toBeVisible();

    learning.isCheckReady = true;
    await expect(page.getByText("2 of 4 right")).toBeVisible();
    await page.getByRole("button", { name: /Question 3 of 4/ }).click();
    await expect(page.getByText("Slower writes")).toBeVisible();
    await page.getByRole("link", { name: "Check in an interview" }).click();
    await expect(page.getByRole("radio", { name: /Python backend/ })).toBeChecked();
  });

  test("an own topic, a failed check and the repetition of a card", async ({ page, backend }) => {
    const learning = backend.learning!;
    await page.goto(`${HOME}/quizzes`);
    await page.getByRole("radio", { name: "Another topic" }).click();
    const create = page.getByRole("button", { name: "Create the quiz" });
    await expect(create).toBeDisabled();
    await page.getByLabel("Name of the topic").fill("Query plans");
    await page.getByRole("radio", { name: "3", exact: true }).click();
    await create.click();
    await expect(page.getByRole("heading", { name: "Query plans" })).toBeVisible();
    expect(backend.bodyOf("POST", "/quizzes")).toMatchObject({
      topic: { title: "Query plans" },
      question_count: 3,
    });

    learning.isCheckFailing = true;
    await page.getByRole("button", { name: /Question 3 of 4/ }).click();
    await page.getByLabel("Your answer").fill("Disk space");
    await page.getByRole("button", { name: "Send the answer" }).click();
    await expect(page.getByText("The check did not work. Send the answer again.")).toBeVisible();
    await expect(page.getByLabel("Your answer")).toHaveValue("Disk space");
    learning.isCheckFailing = false;
    await page.getByRole("button", { name: "Send the answer" }).click();
    await expect(page.getByText("5 out of 10")).toBeVisible();

    await page.getByRole("button", { name: /Question 4 of 4/ }).click();
    await page.getByRole("button", { name: "Show the answer" }).click();
    await page.getByRole("button", { name: "I did not remember" }).click();
    await expect(page.getByText(/This card comes back/)).toBeVisible();
    learning.isCardDue = true;
    await page.getByRole("link", { name: "All quizzes" }).click();
    await expect(page.getByRole("heading", { name: "Cards to repeat: 1" })).toBeVisible();
    await page.getByRole("link", { name: "Repeat the cards" }).click();
    await expect(page.getByText("It is time to repeat this card.")).toBeVisible();
    await page.getByRole("button", { name: "Show the answer" }).click();
    await page.getByRole("button", { name: "It was easy" }).click();
    await page.getByRole("button", { name: "Next card" }).click();
    await expect(page.getByRole("heading", { name: /repeated all these cards/ })).toBeVisible();
  });

  test("a failed quiz and a used up limit are explained", async ({ page, backend }) => {
    const learning = backend.learning!;
    learning.quizLimit = 1;
    learning.failure = "malformed";
    await page.goto(`${HOME}/quizzes`);
    await page.getByRole("button", { name: "Create the quiz" }).click();
    await expect(page.getByText(/does not count as used/)).toBeVisible();
    await page.getByRole("link", { name: "All quizzes" }).click();
    await expect(page.getByRole("heading", { name: /No quizzes are left/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Create the quiz" })).toHaveCount(0);
  });

  test("a quiz is deleted after a question", async ({ page, backend }) => {
    backend.learning!.createQuiz({
      topic: { title: "Query plans" },
      level: "middle",
      language: "en",
      question_count: 5,
    });
    await page.goto(`${HOME}/quizzes/${QUIZ}`);
    await page.getByRole("button", { name: "Delete the quiz" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Delete the quiz" }).click();
    await expect(page).toHaveURL(`${HOME}/quizzes`);
    await expect(page.getByText("You have no quizzes yet")).toBeVisible();
  });

  test("the profile of another workspace is asked for again", async ({ page, backend }) => {
    await page.goto(`${HOME}/knowledge`);
    await expect(page.getByText("Message queues")).toBeVisible();
    backend.learning!.hasSkills = false;
    await page.getByRole("combobox", { name: "Choose a workspace" }).click();
    await page.getByRole("option", { name: "Example Team" }).click();
    await expect(page).toHaveURL(`/w/${TEAM}`);
    await page.getByRole("link", { name: "Knowledge" }).click();
    await expect(page.getByRole("heading", { name: "There is nothing to show yet" })).toBeVisible();
    await expect(page.getByText("Message queues")).toHaveCount(0);
    const paths = backend.requests.map(({ path }) => path);
    // A plain member does not ask for anything about the money.
    expect(paths.filter((path) => path.includes(`${TEAM}/billing`))).toEqual([]);
  });
});
