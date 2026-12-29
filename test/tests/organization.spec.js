import { test, expect } from "@playwright/test";
import { loginUser } from "./fixtures/test-helpers.js";

test.describe("Organization Management", () => {
  test.beforeEach(async ({ page }) => {
    await loginUser(page);
  });

  test("should display organization overview metrics on dashboard", async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForLoadState("domcontentloaded");

    // Check stats cards
    await expect(page.locator("text=Total Organizations").first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator("text=Total Projects").first()).toBeVisible();
    await expect(page.locator("text=Team Members").first()).toBeVisible();

    // Check OrbitPM organization card
    const orgCard = page.locator('text="OrbitPM"').first();
    await expect(orgCard).toBeVisible();
  });

  test("should navigate to organization detail page and view projects and members", async ({ page }) => {
    await page.goto("/dashboard");

    // Click on OrbitPM organization card or link
    const orgLink = page.locator('a[href*="/organization/"]:has-text("OrbitPM")').first();
    if (await orgLink.isVisible({ timeout: 3000 }).catch(() => false)) {
      await orgLink.click();
    } else {
      await page.goto("/organizations");
      await page.locator('a[href*="/organization/"]').first().click();
    }

    await page.waitForURL("**/organization/**", { timeout: 12000 });
    await expect(page.locator('h1:has-text("OrbitPM")')).toBeVisible({ timeout: 8000 });

    // Verify projects section
    await expect(page.locator("text=OrbitPM Web App").first()).toBeVisible();

    // Verify team members list
    await expect(page.locator("text=Team Members, text=Members").first()).toBeVisible();
    await expect(page.locator(".org-member-badge, text=Owner, text=owner").first()).toBeVisible();
  });
});
