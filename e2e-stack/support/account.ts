import { randomInt, randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import { getSetting, open, paceAuth } from "./stack";

export interface Person {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  phone: string;
  password: string;
}

/** Every run has new people, so it does not depend on the data of the previous one. */
export function createPerson(firstName: string): Person {
  const id = randomUUID().replaceAll("-", "").slice(0, 12);
  const username = `${firstName.toLowerCase()}${id}`;
  return {
    firstName,
    lastName: "Example",
    username,
    email: `${username}@example.com`,
    phone: `+1555${randomInt(1e7, 1e8)}`,
    password: `Aa1-${randomUUID()}`,
  };
}

/** Fill the form that is already open. The app signs the new person in. */
export async function signUp(page: Page, person: Person) {
  await page.getByLabel("First name").fill(person.firstName);
  await page.getByLabel("Last name").fill(person.lastName);
  await page.getByLabel("Username").fill(person.username);
  await page.getByLabel("Email").fill(person.email);
  await page.getByLabel("Phone number").fill(person.phone);
  await page.getByLabel("Password").fill(person.password);
  await paceAuth(2);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).not.toHaveURL(/\/signup/, { timeout: 60_000 });
}

export async function signIn(page: Page, person: Person) {
  await page.getByLabel("Username").fill(person.username);
  await page.getByLabel("Password").fill(person.password);
  await paceAuth();
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 60_000 });
}

export async function logOut(page: Page) {
  await paceAuth();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login/);
}

/** The path of the link from the newest letter with this subject. */
export async function readLinkFromEmail(page: Page, email: string, subject: RegExp): Promise<string> {
  const address = new URL("/messages", getSetting("STACK_MAIL_URL"));
  address.searchParams.set("to", email);
  let link: string | undefined;
  await expect
    .poll(
      async () => {
        const response = await page.request.get(address.toString());
        if (!response.ok()) return undefined;
        const letters: { subject: string; text: string }[] = await response.json();
        const letter = letters.findLast((item) => subject.test(item.subject));
        link = letter?.text.match(/https?:\/\/[^\s"<>]+[?&]token=[\w.~%-]+/)?.[0];
        return link;
      },
      { message: `a letter ${subject} with a link`, timeout: 120_000, intervals: [2_000] },
    )
    .toBeTruthy();
  const { pathname, search } = new URL(link!);
  return pathname + search;
}

export async function confirmEmail(page: Page, person: Person) {
  await open(page, await readLinkFromEmail(page, person.email, /verify your email/i));
  await paceAuth();
  await page.getByRole("button", { name: "Confirm my email" }).click();
  await expect(page.getByText("Your email is confirmed.")).toBeVisible();
  await page.getByRole("link", { name: "Continue", exact: true }).click();
}
