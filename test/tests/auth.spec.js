import { test, expect } from "@playwright/test";
import { TEST_USER, loginUser } from "./fixtures/test-helpers.js";

test.describe("Authentication Flows", () => {
  test.beforeEach(async ({ page }) => {
    // Clear cookies & storage before each test
    await page.context().clearCookies();
  });

  test("should successfully login with valid credentials and redirect to dashboard", async ({ page }) => {
    await page.goto("/auth");

    await page.locator("#email").fill(TEST_USER.email);
    await page.locator("#password").fill(TEST_USER.password);
    await page.locator('button:has-text("Login")').click();

    // Verify redirection to /dashboard
    await page.waitForURL("**/dashboard", { timeout: 15000 });
    await expect(page).toHaveURL(/.*dashboard/);

    // Verify dashboard elements are loaded
    await expect(page.locator("text=Total Organizations").first()).toBeVisible({ timeout: 10000 });
  });

  test("should display an error message on invalid credentials", async ({ page }) => {
    await page.goto("/auth");

    await page.locator("#email").fill("wrong-user@orbitpm.com");
    await page.locator("#password").fill("wrongpassword123");
    await page.locator('button:has-text("Login")').click();

    // Verify error message is rendered
    const errorBox = page.locator(".form-message--error, text=Invalid, text=not found").first();
    await expect(errorBox).toBeVisible({ timeout: 8000 });
  });

  test("should toggle between Login and Sign Up forms", async ({ page }) => {
    await page.goto("/auth");

    // Initially in Login mode
    await expect(page.locator('h2:has-text("Login into your account")')).toBeVisible();

    // Click Sign Up footer switch
    await page.locator('button:has-text("Sign Up"), a:has-text("Sign Up")').first().click();

    // Should switch to Create your account
    await expect(page.locator('h2:has-text("Create your account")')).toBeVisible();
    await expect(page.locator('input[name="name"]')).toBeVisible();
    await expect(page.locator('input[name="confirmPassword"]')).toBeVisible();

    // Switch back to Login
    await page.locator('button:has-text("Login"), a:has-text("Login")').first().click();
    await expect(page.locator('h2:has-text("Login into your account")')).toBeVisible();
  });

  test("should navigate to Forgot Password page and back", async ({ page }) => {
    await page.goto("/auth");

    const forgotLink = page.locator('a:has-text("Forgot password?")');
    await expect(forgotLink).toBeVisible();
    await forgotLink.click();

    await page.waitForURL("**/forgot-password");
    await expect(page.locator('button:has-text("Send Reset Link"), button:has-text("Send")').first()).toBeVisible();
  });

  test("should redirect unauthenticated users from protected routes to /auth", async ({ page }) => {
    await page.goto("/dashboard");

    // Should be redirected to /auth
    await page.waitForURL("**/auth", { timeout: 12000 });
    await expect(page).toHaveURL(/.*auth/);
  });
});
