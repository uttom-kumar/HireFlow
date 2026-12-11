import { expect, test } from "@playwright/test";
import path from "node:path";
import { assertSafeTestEnvironment } from "../utils/safetyGuard";
import { makeUniqueSuffix } from "../utils/testCandidateHelper";

const config = assertSafeTestEnvironment();

test.describe("Flow 1: Candidate Register, Search & Apply", () => {
  test("candidate registers with unique email, verifies OTP in test mode, uploads CV, searches job, applies, and sees APPLIED", async ({
    page,
  }) => {
    const suffix = makeUniqueSuffix();
    const candidateEmail = `flow1_${suffix}@test.local`;
    const candidateUsername = `flow1_${suffix}`;
    const candidatePassword = "CandidatePass123!";

    // 1. Register via UI
    await page.goto("/register");
    await page.getByLabel("Full Name").fill(`Flow1 Candidate ${suffix}`);
    await page.getByLabel("Username").fill(candidateUsername);
    await page.getByLabel("Email").fill(candidateEmail);
    await page.getByLabel("Password").fill(candidatePassword);
    await page.getByRole("button", { name: "Create Account" }).click();

    // 2. OTP verify screen (safe test-mode bypass) -> Continue to Login
    await expect(page).toHaveURL(/\/verify-otp/);
    await page.getByLabel("6-Digit OTP").fill(config.testOtp);
    await page.getByRole("button", { name: "Verify OTP" }).click();
    await expect(
      page.getByRole("link", { name: "Continue to Login" })
    ).toBeVisible();
    await page.getByRole("link", { name: "Continue to Login" }).click();

    // 3. Login via UI
    await expect(page).toHaveURL(/\/login/);
    await page.getByLabel("Email").fill(candidateEmail);
    await page.getByLabel("Password").fill(candidatePassword);
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page).toHaveURL(/\/candidate/);

    // 4. Upload sample PDF CV on /candidate/profile (required before apply)
    await page.goto("/candidate/profile");
    const cvInput = page.locator('input[type="file"][accept*="pdf"]');
    await cvInput.setInputFiles(
      path.resolve(__dirname, "..", "fixtures", "sample-cv.pdf")
    );
    await expect(page.getByText("Uploaded", { exact: true })).toBeVisible();

    // 5. Search for seeded published job on /jobs and open details
    await page.goto("/jobs");
    await page.getByLabel("Search jobs").fill(config.jobTitle);
    const jobLink = page.getByRole("link", { name: config.jobTitle }).first();
    await expect(jobLink).toBeVisible();
    await jobLink.click();

    await expect(page).toHaveURL(/\/jobs\/[a-f0-9]+/i);

    // 6. Apply via dialog
    await page.getByRole("button", { name: "Apply Now" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog
      .getByLabel(/cover letter/i)
      .fill("Excited to contribute TypeScript and React skills in E2E test.");
    await dialog.getByRole("button", { name: "Submit Application" }).click();

    await expect(page.getByRole("button", { name: "Applied" })).toBeVisible();

    // 7. Verify APPLIED status on /candidate/applications
    await page.goto("/candidate/applications");
    await expect(page.getByText(config.jobTitle).first()).toBeVisible();
    await expect(page.getByText("APPLIED", { exact: true }).first()).toBeVisible();
  });
});
