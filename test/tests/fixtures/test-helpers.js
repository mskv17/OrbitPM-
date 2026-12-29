import { expect } from "@playwright/test";

export const TEST_USER = {
  email: process.env.TEST_USER_EMAIL || "muhammedsinankv06@gmail.com",
  password: process.env.TEST_USER_PASSWORD || "password123",
  name: "Muhammed Sinan K V",
};

export const BACKUP_USER = {
  email: "admin@orbitpm.com",
  password: "password123",
  name: "OrbitPM Admin",
};

/**
 * Logs in a user through the UI form.
 */
export async function loginUser(page, credentials = TEST_USER) {
  await page.goto("/auth");
  await page.waitForLoadState("domcontentloaded");

  // Ensure login form is displayed
  const emailInput = page.locator("#email");
  await expect(emailInput).toBeVisible({ timeout: 10000 });

  await emailInput.fill(credentials.email);
  await page.locator("#password").fill(credentials.password);

  const loginButton = page.locator('button:has-text("Login")');
  await loginButton.click();

  // Wait for redirect to dashboard
  await page.waitForURL("**/dashboard", { timeout: 15000 });
  await expect(page.locator("text=Organizations").first()).toBeVisible({ timeout: 10000 });
}

/**
 * Navigates from Dashboard into the OrbitPM Web App project board.
 */
export async function navigateToOrbitProject(page) {
  await page.goto("/dashboard");
  await page.waitForLoadState("domcontentloaded");

  // Look for OrbitPM Web App project card or link
  const projectLink = page.locator('a[href*="/project/"]:has-text("OrbitPM Web App")').first();
  if (await projectLink.isVisible({ timeout: 4000 }).catch(() => false)) {
    await projectLink.click();
  } else {
    // Alternatively look for any project link or navigate directly
    const anyProjectLink = page.locator('a[href*="/project/"]').first();
    await anyProjectLink.click();
  }

  await page.waitForURL("**/project/**", { timeout: 15000 });
  await page.waitForLoadState("domcontentloaded");
}

/**
 * Switches the active Project Hub tab (board, prd, frd, wireframes, roadmap).
 */
export async function switchProjectTab(page, tabLabel) {
  const tabButton = page.locator(`.project-hub-tab-btn:has-text("${tabLabel}")`);
  await expect(tabButton).toBeVisible({ timeout: 7000 });
  await tabButton.click();
  await page.waitForTimeout(300); // Wait for tab transition
}
