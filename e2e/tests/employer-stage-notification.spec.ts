import { expect, test } from "@playwright/test";
import { assertSafeTestEnvironment } from "../utils/safetyGuard";
import {
  createIsolatedCandidate,
  findSeededJobId,
  uploadCandidateSampleCv,
} from "../utils/testCandidateHelper";

const config = assertSafeTestEnvironment();

test.describe("Flow 2: Employer Stage Change & Candidate Notification", () => {
  test("employer moves applicant stage to SCREENING and candidate sees new stage + notification", async ({
    browser,
  }) => {
    // Prepare isolated candidate + application via API so this test does not depend on Flow 1
    const candidate = await createIsolatedCandidate(config.apiUrl);
    await uploadCandidateSampleCv(config.apiUrl, candidate.cookie);
    const jobId = await findSeededJobId(config.apiUrl, config.jobTitle);

    const applyRes = await fetch(`${config.apiUrl}/jobs/${jobId}/apply`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: candidate.cookie,
      },
      body: JSON.stringify({
        coverLetter: "Independent E2E application for stage transition check.",
      }),
    });
    expect(applyRes.status).toBe(201);

    // 1. Employer logs in and moves stage APPLIED -> SCREENING
    const employerContext = await browser.newContext();
    const employerPage = await employerContext.newPage();

    await employerPage.goto("/login");
    await employerPage.getByLabel("Email").fill(config.employerEmail);
    await employerPage.getByLabel("Password").fill(config.employerPassword);
    await employerPage.getByRole("button", { name: "Sign In" }).click();
    await expect(employerPage).toHaveURL(/\/employer/);

    await employerPage.goto(`/employer/jobs/${jobId}/applicants`);
    const applicantRow = employerPage.locator("tr", {
      hasText: candidate.email,
    });
    await expect(applicantRow).toBeVisible();
    await applicantRow.getByRole("button", { name: "Review" }).click();

    const reviewDialog = employerPage.getByRole("dialog");
    await expect(
      reviewDialog.getByRole("heading", { name: "Move Application Stage" })
    ).toBeVisible();

    await employerPage.locator("#next-stage-select").click();
    await employerPage.getByRole("option", { name: "Screening" }).click();
    await reviewDialog.getByRole("button", { name: "Update Stage" }).click();

    const confirmDialog = employerPage.getByRole("alertdialog");
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole("button", { name: "Confirm Update" }).click();

    await expect(
      reviewDialog.getByText("SCREENING", { exact: true }).first()
    ).toBeVisible();
    await employerContext.close();

    // 2. Candidate logs in and sees updated stage + notification
    const candidateContext = await browser.newContext();
    const candidatePage = await candidateContext.newPage();

    await candidatePage.goto("/login");
    await candidatePage.getByLabel("Email").fill(candidate.email);
    await candidatePage.getByLabel("Password").fill(candidate.password);
    await candidatePage.getByRole("button", { name: "Sign In" }).click();
    await expect(candidatePage).toHaveURL(/\/candidate/);

    await candidatePage.goto("/candidate/applications");
    await expect(
      candidatePage.getByText("SCREENING", { exact: true }).first()
    ).toBeVisible();

    await candidatePage.goto("/notifications");
    await expect(
      candidatePage.getByText("Application Stage Updated").first()
    ).toBeVisible();
    await expect(
      candidatePage.getByText(/moved to SCREENING/i).first()
    ).toBeVisible();

    await candidateContext.close();
  });
});
