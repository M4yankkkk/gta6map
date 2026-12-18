import { expect, test } from "@playwright/test";

test.describe("SHERLOCKED 3.0", () => {
  test("loads atlas, opens mission list, navigates to mission, submits demo flag, and preserves progress", async ({
    page,
  }) => {
    await page.goto("/");

    // HUD visible with Chapter I and 0 RP, and map finishes initializing
    await expect(page.getByRole("heading", { name: "SHERLOCKED 3.0" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Campaign progress" }).getByText("0 RP", { exact: true })).toBeVisible();
    await expect(page.getByText("0/4", { exact: true })).toBeVisible();
    await expect(page.getByText("Initializing SHERLOCKED 3.0…")).toBeHidden({ timeout: 15000 });
    await page.waitForTimeout(600);
    await page.screenshot({
      path: "test-results/e2e_desktop_ch1.png",
    });

    // Direct navigation to locked Chapter II mission shows unavailable state
    await page.goto("/missions/ch2-01");
    await expect(page.getByText("Mission Unavailable")).toBeVisible();
    await page.getByRole("link", { name: "Back to Map" }).click();

    // Open Mission List drawer and open ch1-01
    await page.getByRole("button", { name: /Missions/i }).click();
    await expect(page.getByText("Mission Directory")).toBeVisible();
    await expect(page.getByText("Harbor Beacon")).toBeVisible();
    await page.getByRole("link", { name: "Open" }).first().click();

    // Mission page loads & flag submission works
    await expect(page.getByRole("heading", { name: "Harbor Beacon" })).toBeVisible();
    await page.screenshot({
      path: "test-results/e2e_mission_page.png",
    });
    await page.getByPlaceholder("Enter flag (e.g. DEMO{solve})").fill("DEMO{solve}");
    await page.getByRole("button", { name: "Submit Flag" }).click();

    await expect(page.getByText(/Flag accepted! \+100 RP awarded/i)).toBeVisible();

    // Return to map and verify 100 RP persisted across reload
    await page.getByRole("link", { name: "Back to Map" }).click();
    await expect(page.getByRole("region", { name: "Campaign progress" }).getByText("100 RP", { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("region", { name: "Campaign progress" }).getByText("100 RP", { exact: true })).toBeVisible();
  });

  test("supports mobile viewport 390x844 without overlapping controls", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "SHERLOCKED 3.0" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Zoom in" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Missions/i })).toBeVisible();
    await expect(page.getByText("Initializing SHERLOCKED 3.0…")).toBeHidden({ timeout: 15000 });
    await page.waitForTimeout(500);
    await page.screenshot({
      path: "test-results/e2e_mobile_ch1.png",
    });
  });
});

test("mission card follows its point and closes with Escape", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await expect(page.getByText("Initializing SHERLOCKED 3.0…")).toBeHidden();
  await page.getByRole("button", { name: "Missions", exact: true }).click();
  await page.getByRole("button", { name: "Locate" }).first().click();
  const card = page.getByRole("complementary", { name: /Mission preview/ });
  await expect(card).toBeVisible();
  await expect(card.getByRole("link", { name: "View Mission" })).toBeVisible();
  const before = (await card.boundingBox())!;
  await page.mouse.move(250, 300);
  await page.mouse.down();
  await page.mouse.move(330, 300, { steps: 10 });
  await expect.poll(async () => (await card.boundingBox())!.x - before.x).toBeGreaterThan(60);
  await page.mouse.up();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(card).toBeInViewport({ ratio: 0.99 });
  await page.screenshot({ path: "test-results/mission-popup.png" });
  const anchor = (await card.boundingBox())!;
  await page.keyboard.press("Escape");
  await expect(card).toBeHidden();
  await page.mouse.move(anchor.x + anchor.width / 2, anchor.y + anchor.height + 26);
  const hover = page.locator(".vice-hover-popup");
  await expect(hover).toContainText("Harbor Beacon");
  await expect(hover).toContainText("100 RP");
  await page.mouse.move(100, 150);
  await expect(hover).toBeHidden();
});

test("chapter overview opens geographic detail and keeps future chapters locked", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    localStorage.setItem("vice-city-ctf.demo-progress.v1", JSON.stringify({
      highestUnlockedChapter: 4, totalRP: 1600, solvedMissionIds: ["ch4-01"],
    }));
    localStorage.setItem("vice-city-ctf.demo-ack-chapter.v1", "4");
  });
  await page.goto("/");
  const current = page.locator(".map-chapter", { hasText: "Off the Grid" });
  const locked = page.locator(".map-chapter", { hasText: "Vice & Power" });
  await expect(locked).toBeDisabled();
  await expect(locked).toContainText("2,300 RP");
  await page.getByRole("button", { name: "Zoom out" }).click();
  await expect(current).toBeInViewport();
  await expect(current).toContainText("1/5 solved");
  await page.screenshot({ path: "test-results/chapter-overview.png" });
  await current.click();
  await expect(current).toBeHidden();
  await expect(locked).toBeVisible();
});
