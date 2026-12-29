// Run against a local build connected to a disposable Backend and a fresh platform admin.
// This enables MFA permanently for that account. Never capture traces or log credentials.
import { readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import jsQR from "jsqr";
import { PNG } from "pngjs";
import { URI, TOTP } from "otpauth";

const { MFA_USERNAME, MFA_PASSWORD, E2E_CHANNEL } = process.env;
const origin = new URL(process.env.MFA_ORIGIN ?? "http://127.0.0.1:37422").origin;
if (
  !MFA_USERNAME ||
  !MFA_PASSWORD ||
  !["127.0.0.1", "localhost"].includes(new URL(origin).hostname)
) {
  throw new Error("Provide MFA_USERNAME and MFA_PASSWORD for a disposable admin on localhost");
}

const browser = await chromium.launch({ channel: E2E_CHANNEL });
let step = "open profile";
try {
  let page = await browser.newPage({ locale: "en-US" });
  const click = (name) => page.getByRole("button", { name, exact: true }).click();
  const logout = async (button = "Log out") => {
    await click(button);
    await page.waitForURL(/\/login/);
  };
  async function login({ otp, recovery, status = 200, viaDashboard = false } = {}) {
    await page.goto(origin + (viaDashboard ? "/login" : "/login?redirect=%2Fprofile"));
    await page.getByLabel("Username").fill(MFA_USERNAME);
    await page.getByLabel("Password").fill(MFA_PASSWORD);
    if (otp) await page.getByLabel("Authenticator code").fill(otp.generate());
    if (recovery) {
      await click("Use a recovery code");
      await page.getByLabel("Recovery code", { exact: true }).fill(recovery);
    }
    const [response] = await Promise.all([
      page.waitForResponse("**/api/auth/login"),
      click("Sign in"),
    ]);
    console.log(step, response.status());
    if (response.status() !== status) throw new Error();
    if (status === 200) {
      if (viaDashboard) {
        await page.getByRole("link", { name: "Profile", exact: true }).click();
      }
      await page.waitForURL("**/profile");
      await page.getByRole("button", { name: "Log out" }).waitFor();
    } else {
      await page.getByRole("alert").first().waitFor();
    }
  }

  async function issue(otp, button) {
    await page.getByLabel("Authenticator code").fill(otp.generate());
    await click(button);
    const list = page.getByRole("list", { name: "Recovery codes" });
    await list.waitFor();
    const codes = await list.locator("li code").allTextContents();
    if (new Set(codes).size !== 10 || codes.length !== 10) throw new Error();
    const [file] = await Promise.all([page.waitForEvent("download"), click("Download codes")]);
    try {
      if ((await readFile(await file.path(), "utf8")).trim() !== codes.join("\n"))
        throw new Error();
    } finally {
      await file.delete();
    }
    await logout("I’ve saved my codes");
    return codes;
  }

  async function scan(button) {
    await click(button);
    const qr = page.getByRole("img", { name: "Authenticator QR code" });
    const { data, width, height } = PNG.sync.read(await qr.screenshot());
    const otp = URI.parse(jsQR(new Uint8ClampedArray(data), width, height).data);
    if (!(otp instanceof TOTP)) throw new Error();
    return otp;
  }

  await login();
  step = "scan rendered QR";
  const otp = await scan("Set up two-factor authentication");
  step = "activate MFA and save codes";
  const codes = await issue(otp, "Enable two-factor authentication");
  step = "reject password alone";
  await login({ status: 401 });
  step = "accept authenticator";
  await login({ otp });
  await logout();
  step = "accept recovery code";
  await login({ recovery: codes[0] });
  await logout();
  step = "reject reuse";
  await login({ recovery: codes[0], status: 401 });
  step = "sign in to replace codes";
  await login({ otp });
  step = "replace and save codes";
  await click("Set up two-factor authentication");
  const fresh = await issue(otp, "Generate new recovery codes");
  step = "reject unused previous code";
  await login({ recovery: codes[1], status: 401 });
  step = "accept replacement code";
  await login({ recovery: fresh[0], viaDashboard: true });
  step = "scan QR for the new device";
  const replacement = await scan("Replace lost authenticator");
  const recoveryPage = page;
  page = await browser.newPage({ locale: "en-US" });
  step = "old device still works before confirmation";
  await login({ otp });
  step = "deny replacement in a normal session";
  await click("Replace lost authenticator");
  await page.getByText(/^Sign out and sign in with a recovery code/).waitFor();
  const oldPage = page;
  page = recoveryPage;
  step = "confirm replacement and save new codes";
  const finalCodes = await issue(replacement, "Confirm new authenticator");
  step = "revoke independent session";
  await oldPage.reload();
  await oldPage.waitForURL(/\/login/);
  await oldPage.close();
  step = "reject lost device";
  await login({ otp, status: 401 });
  step = "reject unused pre-replacement code";
  await login({ recovery: fresh[1], status: 401 });
  step = "accept new authenticator";
  await login({ otp: replacement });
  await logout();
  step = "accept new recovery code";
  await login({ recovery: finalCodes[0] });
  await logout();
  step = "reject replay after replacement";
  await login({ recovery: finalCodes[0], status: 401 });
  console.log("Live MFA flow passed");
} catch (error) {
  // Playwright errors can include the values passed to fill().
  console.error("Live MFA flow failed:", step, error.name);
  process.exitCode = 1;
} finally {
  await browser.close();
}
