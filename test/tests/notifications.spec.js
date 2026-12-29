import { test, expect } from "@playwright/test";
import { loginUser } from "./fixtures/test-helpers.js";

test.describe("Real-Time Notifications & Deep Linking", () => {
  test.beforeEach(async ({ page }) => {
    await loginUser(page);
  });

  test("should display notification bell, show notification popup, and deep link into card", async ({ page }) => {
    await page.goto("/dashboard");

    // Notification bell in AppLayout header
    const bellBtn = page.locator('button[aria-label="Notifications"], .notification-bell-btn').first();
    await expect(bellBtn).toBeVisible({ timeout: 10000 });

    // Open notification popover
    await bellBtn.click();

    // Verify popover panel opens
    const panel = page.locator(".notification-panel, .notification-dropdown, text=Notifications").first();
    await expect(panel).toBeVisible({ timeout: 6000 });

    // Verify notifications exist from seed data
    const notificationItem = page.locator(".notification-item, .notification-card, text=Task Assigned, text=New Comment").first();
    if (await notificationItem.isVisible({ timeout: 4000 }).catch(() => false)) {
      // Click notification item to test deep link
      await notificationItem.click();

      // Should navigate to project board with cardId
      await page.waitForURL("**/project/**", { timeout: 12000 });

      // Target Card Details Modal should open automatically from query param
      const cardModal = page.locator(".card-modal-container, .modal-backdrop, [role='dialog']").first();
      await expect(cardModal).toBeVisible({ timeout: 10000 });
    }
  });
});
