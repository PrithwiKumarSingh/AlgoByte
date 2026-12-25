import { expect, test } from "@playwright/test";

test.describe("AlgoByte public landing, theme, and auth protection", () => {
  test("renders hero, interactive algorithm visualizer, and toggles theme", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", {
        name: /Master DSA\. Track Your Progress\. Ace Your Interviews\./i,
      })
    ).toBeVisible();

    await expect(
      page.getByText(/Interactive Algorithm Demonstration — Bubble Sort/i)
    ).toBeVisible();

    const playBtn = page.getByRole("button", { name: /Play/i });
    await playBtn.click();
    await expect(page.getByRole("button", { name: /Pause/i })).toBeVisible();

    const themeBtn = page.getByRole("button", { name: /Switch to .* theme/i });
    await themeBtn.click();
  });

  test("redirects unauthenticated dashboard access to login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
    await expect(
      page.getByRole("button", { name: /Continue with Google/i })
    ).toBeVisible();
  });

  test("has no horizontal overflow on mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");

    const hasOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    expect(hasOverflow).toBe(false);
  });
});
