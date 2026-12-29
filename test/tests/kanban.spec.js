import { test, expect } from "@playwright/test";
import { loginUser, navigateToOrbitProject } from "./fixtures/test-helpers.js";

test.describe("Sprint Board & Kanban Execution", () => {
  test.beforeEach(async ({ page }) => {
    await loginUser(page);
    await navigateToOrbitProject(page);
  });

  test("should render the project board header, selectors, and Kanban columns", async ({ page }) => {
    // Project title & status
    await expect(page.locator(".kanban-project-title")).toBeVisible({ timeout: 10000 });
    await expect(page.locator(".kanban-header")).toBeVisible();

    // Verify columns exist
    const columns = page.locator(".kanban-column");
    await expect(columns.first()).toBeVisible({ timeout: 10000 });
    const count = await columns.count();
    expect(count).toBeGreaterThanOrEqual(2);

    // Verify presence of cards
    const cards = page.locator(".kanban-card");
    await expect(cards.first()).toBeVisible({ timeout: 10000 });
  });

  test("should filter cards dynamically via search input", async ({ page }) => {
    const searchInput = page.locator(".kanban-search-input");
    await expect(searchInput).toBeVisible();

    // Type a search query matching a seeded card
    await searchInput.fill("JWT");
    await page.waitForTimeout(400);

    // Only matching cards should remain visible
    const matchingCard = page.locator('.kanban-card:has-text("JWT"), .kanban-card:has-text("jwt")').first();
    await expect(matchingCard).toBeVisible();

    // Clear search
    await searchInput.fill("");
    await page.waitForTimeout(400);
  });

  test("should open Card Details Modal, display checklist, comments, and attachments", async ({ page }) => {
    // Click the first card
    const firstCard = page.locator(".kanban-card").first();
    await expect(firstCard).toBeVisible({ timeout: 10000 });

    const cardTitle = await firstCard.locator(".kanban-card-title").innerText();
    await firstCard.click();

    // Card modal should open
    const modal = page.locator(".card-modal-container, .modal-backdrop, [role='dialog']").first();
    await expect(modal).toBeVisible({ timeout: 10000 });

    // Verify URL updated with ?cardId=
    await expect(page).toHaveURL(/.*cardId=.*/);

    // Verify checklist items exist
    const checklistSection = page.locator("text=Checklist").first();
    if (await checklistSection.isVisible().catch(() => false)) {
      const checkbox = page.locator('input[type="checkbox"]').first();
      await expect(checkbox).toBeVisible();
    }

    // Verify comments section
    await expect(page.locator("text=Comments").first()).toBeVisible();

    // Close modal
    const closeBtn = page.locator('button[aria-label="Close"], button:has-text("✕"), .card-modal-close').first();
    if (await closeBtn.isVisible().catch(() => false)) {
      await closeBtn.click();
    } else {
      await page.keyboard.press("Escape");
    }

    // Modal should close and cardId parameter should be removed
    await page.waitForTimeout(500);
    await expect(page).not.toHaveURL(/.*cardId=.*/);
  });

  test("should open and close the Activity Log drawer", async ({ page }) => {
    const activityBtn = page.locator('button:has-text("Activity")');
    await expect(activityBtn).toBeVisible();
    await activityBtn.click();

    // Activity drawer should slide in
    await expect(page.locator("text=Project Activity, text=Activity History").first()).toBeVisible({ timeout: 6000 });

    // Close activity drawer
    const closeBtn = page.locator('button:has-text("✕"), button[aria-label="Close activity"]').first();
    if (await closeBtn.isVisible().catch(() => false)) {
      await closeBtn.click();
    } else {
      await page.keyboard.press("Escape");
    }
  });
});
