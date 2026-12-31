import { mkdirSync } from "node:fs";
import path from "node:path";
import { expect, type Page } from "@playwright/test";

export function getSetting(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name}. The README describes the variables of this run.`);
  return value;
}

/** The gateway takes 10 requests in a minute on the sign-in routes, with a small burst. */
const AUTH_REQUEST_MS = 6_500;
let authFreeAt = 0;

/** Wait for the turn of the next requests to the sign-in routes. */
export async function paceAuth(requests = 1) {
  const wait = authFreeAt - Date.now();
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  authFreeAt = Date.now() + requests * AUTH_REQUEST_MS;
}

/** Open an address. A full page load restores the session, which is a request to a sign-in route. */
export async function open(page: Page, address: string) {
  await paceAuth();
  await page.goto(new URL(address, getSetting("STACK_UI_URL")).toString());
}

export async function reload(page: Page) {
  await paceAuth();
  await page.reload();
}

export async function openSection(page: Page, name: string) {
  await page
    .getByRole("navigation", { name: "Navigation" })
    .getByRole("link", { name, exact: true })
    .click();
}

const WORKSPACE_URL = /\/w\/([0-9a-f-]{36})/;

export async function getCurrentWorkspaceId(page: Page): Promise<string> {
  await expect(page).toHaveURL(WORKSPACE_URL);
  return page.url().match(WORKSPACE_URL)?.[1] ?? "";
}

/** Numbered pictures of the main steps. Without STACK_SCREENS, there are none. */
export function createScreenshots(scenario: string) {
  let count = 0;
  return async (page: Page, step: string) => {
    const folder = process.env.STACK_SCREENS;
    if (!folder) return;
    mkdirSync(folder, { recursive: true });
    count += 1;
    const name = `${scenario}-${String(count).padStart(2, "0")}-${step}.png`;
    await page.screenshot({ path: path.join(folder, name), fullPage: true });
  };
}
