import { expect, test } from "@playwright/test";
import { assertSafeTestEnvironment } from "../utils/safetyGuard";
import { createIsolatedCandidate } from "../utils/testCandidateHelper";

const config = assertSafeTestEnvironment();

test.describe("Flow 3: Route & Role Security Guards", () => {
  test("redirects unauthenticated visitors on /candidate to /login", async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto("/candidate");
    await expect(page).toHaveURL(/\/login\?redirect=%2Fcandidate/);

    await context.close();
  });

  test("shows 403 Access Denied when a CANDIDATE navigates to /employer/jobs", async ({
    browser,
  }) => {
    const candidate = await createIsolatedCandidate(config.apiUrl);
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto("/login");
    await page.getByLabel("Email").fill(candidate.email);
    await page.getByLabel("Password").fill(candidate.password);
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page).toHaveURL(/\/candidate/);

    await page.goto("/employer/jobs");
    await expect(page.getByText("403 — Access Denied")).toBeVisible();

    await context.close();
  });
});
