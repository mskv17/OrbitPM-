import { test, expect } from "@playwright/test";

for (const [path, endpoint, successText] of [
  ["verify-email", "auth/verify-email", "Email verified"],
  ["reset-password", "auth/verify-reset-token", "New Password"],
  ["accept-invitation", "invites/verify-token", "Test Organization"],
]) {
  test(`${path} verifies once per link after success and failure`, async ({ page }) => {
    const tokens = [];
    await page.route("**/init-session", route =>
      route.fulfill({ json: { sessionId: "test-session", token: "test-session-token" } })
    );
    await page.route(`**/${endpoint}`, route => {
      const { token } = route.request().postDataJSON();
      tokens.push(token);
      if (token === "expired") {
        return route.fulfill({ status: 400, json: { message: "Link expired" } });
      }
      return route.fulfill({
        json: { success: true, data: { organization: { name: "Test Organization" }, role: "member" } },
      });
    });

    await page.goto(`/${path}?token=valid`);
    await expect(page.getByText(successText, { exact: true })).toBeVisible();
    await page.evaluate(() => {
      history.pushState(null, "", "?token=expired");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    await expect(page.getByText("Link expired")).toBeVisible();
    // Force another router render with the same token.
    await page.evaluate(() => {
      history.pushState(null, "", "?token=expired&view=again");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("Link expired")).toBeVisible();
    expect(tokens).toEqual(["valid", "expired"]);
  });
}
