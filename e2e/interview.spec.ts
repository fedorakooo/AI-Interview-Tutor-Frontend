import { interviewEventId, PERSONAL, SESSION } from "./support/backend";
import { expect, test } from "./support/test";

const INTERVIEW = `/w/${PERSONAL}/interviews/${SESSION}`;

test("a new person goes from the sign-up to the report", async ({
  page,
  backend,
}) => {
  backend.isEmailVerified = false;
  await page.goto("/signup");
  await page.getByLabel("First name").fill("Robin");
  await page.getByLabel("Last name").fill("Example");
  await page.getByLabel("Username").fill("robin.doe");
  await page.getByLabel("Email").fill("robin@example.com");
  await page.getByLabel("Phone number").fill("+12345678901");
  await page.getByLabel("Password").fill("password1");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(`/w/${PERSONAL}`);
  await expect(
    page.getByRole("heading", { name: "Confirm your email to start" }),
  ).toBeVisible();

  await page.goto("/verify-email?token=link-token");
  await page.getByRole("button", { name: "Confirm my email" }).click();
  await page.getByRole("link", { name: "Continue" }).click();

  await page
    .getByRole("main")
    .getByRole("link", { name: "New interview" })
    .click();
  await expect(page.getByText("Interviews left: 3")).toBeVisible();
  await page.getByRole("radio", { name: /Python backend/ }).click();
  await page.getByRole("button", { name: "Start the interview" }).click();
  await expect(page).toHaveURL(INTERVIEW);

  const answer = page.getByLabel("Your answer");
  await expect(page.getByText("Tell me about yourself")).toBeVisible();
  await answer.fill("I write Python");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("What is a deadlock?")).toBeVisible();
  await page.getByRole("button", { name: "Hint" }).click();
  await expect(page.getByText("Think about two locks")).toBeVisible();
  await page.getByRole("button", { name: "I don't know, next" }).click();

  await expect(page).toHaveURL(`${INTERVIEW}/report`);
  await expect(page.getByText("72%", { exact: true })).toBeVisible();
  await expect(page.getByText("With a hint").first()).toBeVisible();
  await expect(page.getByRole("link", { name: /About indexes/ })).toBeVisible();
  await expect(
    page.getByText(/close topic: Relational databases/),
  ).toBeVisible();
});

test("a reload restores the conversation without duplicates", async ({
  page,
  backend,
}) => {
  await backend.signIn();
  backend.startInterview();
  await page.goto(INTERVIEW);
  await page.getByLabel("Your answer").fill("I write Python");
  await page.getByRole("button", { name: "Send" }).click();
  const log = page.getByRole("log");
  await expect(log.getByText("What is a deadlock?")).toBeVisible();

  await page.reload();
  await expect(log.getByText("What is a deadlock?")).toHaveCount(1);
  await expect(log.getByText("I write Python")).toHaveCount(1);
  await expect(log.getByText("Tell me about yourself")).toHaveCount(1);
  expect(backend.hellos.at(-1)?.last_event_id).toBeNull();
});

test("a lost network is visible, and the interview goes on with a new token", async ({
  page,
  context,
  backend,
}) => {
  await backend.signIn();
  backend.startInterview();
  await page.goto(INTERVIEW);
  await expect(
    page.getByRole("log").getByText("Tell me about yourself"),
  ).toBeVisible();
  await expect(page.getByText("Connecting to the interviewer")).toBeHidden();
  const before = backend.hellos.length;

  await context.setOffline(true);
  await expect(
    page.getByText("The connection is lost. Reconnecting…"),
  ).toBeVisible();
  await page.getByLabel("Your answer").fill("Typed without a network");
  await context.setOffline(false);

  await expect(
    page.getByText("The connection is lost. Reconnecting…"),
  ).toBeHidden();
  await expect(page.getByLabel("Your answer")).toHaveValue(
    "Typed without a network",
  );
  await expect(
    page.getByRole("log").getByText("Tell me about yourself"),
  ).toHaveCount(1);
  expect(backend.hellos.length).toBeGreaterThan(before);
  expect(backend.hellos.at(-1)?.last_event_id).toBe(interviewEventId(1));
  const tokens = backend.hellos.map(({ token }) => token);
  expect(new Set(tokens).size).toBe(tokens.length);
});

test("a rejected answer is restored beside the draft without truncation", async ({ page, backend }) => {
  await backend.signIn();
  backend.startInterview();
  backend.rejectNextAnswer = true;
  await page.goto(INTERVIEW);
  const field = page.getByLabel("Your answer");
  const send = page.getByRole("button", { name: "Send" });
  await field.fill("First answer");
  await send.click();
  const restore = page.getByRole("button", { name: "Put it back into the answer field" });
  await expect(restore).toBeVisible();

  const draft = "b".repeat(8000);
  await field.fill(draft);
  await restore.click();
  await expect(field).toHaveValue("First answer\n" + draft);
  await expect(send).toBeDisabled();
  await expect(page.getByText(/Shorten your answer/)).toBeVisible();
  await field.press("Control+Enter");
  await expect(field).toHaveValue("First answer\n" + draft);

  await field.fill("First answer, revised");
  await field.press("Control+Enter");
  await expect(page.getByRole("log").getByText("What is a deadlock?")).toBeVisible();
  await expect(field).toHaveValue("");
});

test("a malformed reply offers recovery from the last confirmed event", async ({ page, backend }) => {
  await backend.signIn();
  backend.startInterview();
  backend.corruptNextReply = true;
  const diagnostics: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "warning" && message.text().startsWith("Invalid interview frame")) {
      diagnostics.push(message.text());
    }
  });
  await page.goto(INTERVIEW);
  const log = page.getByRole("log");
  await expect(log.getByText("Tell me about yourself")).toBeVisible();
  await page.getByLabel("Your answer").fill("I write Python");
  await page.getByRole("button", { name: "Send" }).click();

  const warning = page.getByRole("alert").filter({ hasText: "could not be read" });
  await expect(warning).toBeVisible();
  expect(diagnostics).toEqual(["Invalid interview frame seq: invalid_type"]);
  await warning.getByRole("button", { name: "Try again" }).click();
  await expect(log.getByText("What is a deadlock?")).toBeVisible();
  await expect(warning).toBeHidden();
  await expect(log.getByText("I write Python")).toHaveCount(1);
  expect(backend.hellos.at(-1)?.last_event_id).toBe(interviewEventId(1));
  await expect(page).toHaveURL(INTERVIEW);
});

test("the token is never a part of an address", async ({ page, backend }) => {
  await backend.signIn();
  backend.startInterview();
  await page.goto(INTERVIEW);
  await expect(
    page.getByRole("log").getByText("Tell me about yourself"),
  ).toBeVisible();
  expect(backend.connectionTokens.length).toBeGreaterThan(0);
  expect(backend.urls.some((url) => url.endsWith("/api/v1/interview/ws"))).toBe(
    true,
  );
  expect(
    backend.urls.filter((url) => /token=|connection-token-\d/.test(url)),
  ).toEqual([]);
});

test("an interview without a CV works after the consent is refused", async ({
  page,
  backend,
}) => {
  await backend.signIn();
  await page.goto(`/w/${PERSONAL}/interviews/new`);
  await page.getByRole("radio", { name: /Python backend/ }).click();
  await expect(
    page.getByText("An external AI provider will read your CV"),
  ).toBeVisible();
  await expect(page.getByRole("radio", { name: "Without a CV" })).toBeChecked();
  await page.getByRole("button", { name: "Start the interview" }).click();
  await expect(page).toHaveURL(INTERVIEW);
  expect(backend.bodyOf("POST", "/interview-sessions")).toMatchObject({
    cv_id: null,
  });

  await page.getByLabel("Your answer").fill("I write Python");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("What is a deadlock?")).toBeVisible();
  await page.getByRole("button", { name: "I don't know, next" }).click();
  await expect(page).toHaveURL(`${INTERVIEW}/report`);
  await expect(page.getByText("72%", { exact: true })).toBeVisible();

  expect(backend.hasConsent).toBe(false);
  const sent = backend.requests.filter(({ method }) => method === "POST").map(({ path }) => path);
  expect(sent.filter((path) => /consents|cvs/.test(path))).toEqual([]);
});

test("a CV is uploaded only after the consent and goes into the interview", async ({
  page,
  backend,
}) => {
  await backend.signIn();
  await page.goto(`/w/${PERSONAL}/interviews/new`);
  await page.getByRole("radio", { name: /Python backend/ }).click();
  await expect(page.getByLabel("Upload a CV")).toBeHidden();
  await page
    .getByRole("button", { name: "I agree to the processing of my CV" })
    .click();
  // The browser writes its own words on a visible file input, so people see only the label.
  await expect(page.getByLabel("Upload a CV")).toHaveCSS("width", "1px");
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.getByText("Upload a CV").click(),
  ]);
  await chooser.setFiles({
    name: "resume.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4"),
  });
  await page.getByRole("radio", { name: "resume.pdf" }).click();
  await page.getByRole("button", { name: "Start the interview" }).click();
  await expect(page).toHaveURL(INTERVIEW);
  expect(backend.bodyOf("POST", "/interview-sessions")).toMatchObject({
    cv_id: "cv",
  });
});

test("a job description becomes an interview after a review", async ({
  page,
  backend,
}) => {
  await backend.signIn();
  await page.goto(`/w/${PERSONAL}/interviews/new`);
  await page.getByRole("tab", { name: "Job description" }).click();
  await page
    .getByLabel("Text of the job description")
    .fill("We look for a backend engineer");
  await page.getByRole("button", { name: "Prepare the topics" }).click();
  await page.getByRole("checkbox", { name: "SQL" }).click();
  await page.getByRole("button", { name: "Start the interview" }).click();
  await expect(page).toHaveURL(INTERVIEW);
  expect(backend.bodyOf("POST", "/interview-session")).toEqual({
    topic_ids: ["concurrency"],
    cv_id: null,
  });
});

test("a person deletes one interview and gets a copy of the data", async ({
  page,
  backend,
}) => {
  await backend.signIn();
  backend.startInterview();
  await page.goto(INTERVIEW);
  await page.getByLabel("Your answer").fill("I write Python");
  await page.getByRole("button", { name: "Send" }).click();
  await page.getByRole("button", { name: "I don't know, next" }).click();
  await page.getByRole("button", { name: "Delete the interview" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete the interview" })
    .click();
  await expect(page).toHaveURL(`/w/${PERSONAL}/interviews`);
  await expect(page.getByText("Python backend")).toBeHidden();

  await page.goto("/profile");
  await page.getByRole("button", { name: "Prepare a copy" }).click();
  await expect(page.getByRole("button", { name: "Download" })).toBeVisible();
});
