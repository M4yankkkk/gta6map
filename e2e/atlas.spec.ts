import { expect, test } from "@playwright/test";

test.describe("SHERLOCKED 3.0", () => {
  test("loads atlas, opens mission list, navigates to mission, submits demo flag, and preserves progress", async ({
    page,
  }) => {
    await page.goto("/");

    // HUD visible with Chapter I and 0 RP, and map finishes initializing
    await expect(page.getByRole("heading", { name: "SHERLOCKED 3.0" })).toBeVisible();
    await page.getByRole("button", { name: "Progress", exact: true }).click();
    await expect(page.getByRole("region", { name: "Campaign progress" }).getByText("0 RP", { exact: true })).toBeVisible();
    await expect(page.getByText("0/4", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Collapse progress" }).click();
    await expect(page.getByRole("region", { name: "Campaign progress" })).toBeHidden();
    await expect(page.locator(".atlas-loading")).toBeHidden({ timeout: 15000 });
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
    await page.getByRole("button", { name: "Progress", exact: true }).click();
    await expect(page.getByRole("region", { name: "Campaign progress" }).getByText("100 RP", { exact: true })).toBeVisible();
    await page.reload();
    await page.getByRole("button", { name: "Progress", exact: true }).click();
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
    await expect(page.locator(".atlas-loading")).toBeHidden({ timeout: 15000 });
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
  await expect(page.locator(".atlas-loading")).toBeHidden();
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

test("mission directory filters, attachment inspection and hints", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Missions", exact: true }).click();
  const directory = page.getByRole("dialog", { name: "Mission Directory" });
  await expect(directory).toBeVisible();
  await page.screenshot({ path: "test-results/directory.png" });
  await directory.getByRole("searchbox").fill("harbor beacon");
  await directory.getByRole("combobox").selectOption("crypto");
  await directory.getByText("Clear filters").click();
  await directory.getByRole("button", { name: "Available" }).click();
  await directory.getByRole("combobox").selectOption("web");
  await expect(directory.getByText("Harbor Beacon")).toBeVisible();
  await directory.getByRole("link", { name: "Open" }).first().click();
  await page.getByRole("button", { name: "Inspect" }).click();
  await expect(page.getByText(/HTTP\/1.1 200 OK/)).toBeVisible();
  await page.getByRole("button", { name: /Reveal/ }).click();
  await expect(page.getByText(/Look at custom/)).toBeVisible();
  await expect(page.locator("code").getByText("X-Station-*")).toBeVisible();
  await page.screenshot({ path: "test-results/briefing.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "test-results/briefing-mobile.png", fullPage: true });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole("link", { name: "Back to Map" }).click();
  await page.getByRole("button", { name: "Missions", exact: true }).click();
  await directory.getByRole("combobox").selectOption("all");
  await page.screenshot({ path: "test-results/directory-mobile.png" });
  await page.keyboard.press("Escape");
  await expect(directory).toBeHidden();
});

test("chapter unlock offers the new region below the map title", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("vice-city-ctf.demo-progress.v1", JSON.stringify({
      totalRP: 200, highestUnlockedChapter: 1, solvedMissionIds: ["ch1-02", "ch1-03"],
    }));
  });
  await page.goto("/missions/ch1-01");
  await page.getByLabel("Mission flag").fill("DEMO{solve}");
  await page.getByRole("button", { name: "Submit Flag" }).click();
  await expect(page.getByText(/Flag accepted!/)).toBeVisible();
  await page.getByRole("link", { name: "Back to Map" }).click();
  const reveal = page.getByRole("region", { name: "Chapter II unlocked" });
  await expect(reveal.getByRole("heading", { name: "Breaking In" })).toBeVisible();
  await expect(page.locator(".atlas-loading")).toBeHidden();
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 844 });
    const brand = (await page.getByText("Operation Sundown", { exact: true }).boundingBox())!;
    await expect(reveal).toBeInViewport({ ratio: 1 });
    expect((await reveal.boundingBox())!.y).toBeGreaterThan(brand.y + brand.height);
    await page.screenshot({ path: `test-results/reveal-${width}.png` });
  }
  await reveal.getByRole("button", { name: "Explore Leonida Keys" }).click();
  await expect(reveal).toBeHidden();
});

test("demo players join a crew, share solves and see their ranking", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Crew", exact: true }).click();
  await expect(page).toHaveURL(/\/crew$/);
  await page.getByRole("link", { name: "Register" }).first().click();
  await expect(page.getByRole("heading", { name: "Register" })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "test-results/register.png", fullPage: true });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.setViewportSize({ width: 1280, height: 800 });
  const credentials = async (name: string) => {
    await page.getByLabel("Username").fill(name);
    await page.getByLabel("Demo password", { exact: true }).fill("demo-only-123");
  };
  await credentials("Raven");
  await page.getByLabel("Crew name").fill("Night Runners");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Night Runners" })).toBeVisible();
  await page.getByText("Invite a member").click();
  const code = await page.locator("details button").innerText();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/register");
  await credentials("Cipher");
  await page.getByRole("button", { name: "Join crew" }).click();
  await page.getByLabel("Invite code").fill(code);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Night Runners" })).toBeVisible();
  await page.goto("/missions/ch1-01");
  await page.getByLabel("Mission flag").fill("DEMO{solve}");
  await page.getByRole("button", { name: "Submit Flag" }).click();
  await expect(page.getByText(/Flag accepted!/)).toBeVisible();
  await page.goto("/crew");
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/login");
  await page.setViewportSize({ width: 390, height: 844 });
  await credentials("Raven");
  await page.screenshot({ path: "test-results/login.png", fullPage: true });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.locator(".crew-row").filter({ hasText: "Cipher" })).toContainText("100 RP");
  await page.screenshot({ path: "test-results/crew.png" });
  const teammate = await page.context().newPage();
  await teammate.goto("/login");
  await teammate.getByLabel("Username").fill("Cipher");
  await teammate.getByLabel("Demo password", { exact: true }).fill("demo-only-123");
  await teammate.getByRole("button", { name: "Log in" }).click();
  await expect(teammate.getByRole("heading", { name: "Night Runners" })).toBeVisible();
  await teammate.goto("/missions/ch1-02");
  await teammate.getByLabel("Mission flag").fill("DEMO{solve}");
  await teammate.getByRole("button", { name: "Submit Flag" }).click();
  await expect(page.locator(".crew-row").filter({ hasText: "Cipher" })).toContainText("200 RP");
  await teammate.close();
  await page.getByRole("link", { name: "Back to Map" }).click();
  await page.getByRole("button", { name: "Leaderboard" }).click();
  await expect(page.getByRole("heading", { name: "Leaderboard" })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "test-results/standings.png", fullPage: true });
  await page.getByLabel("Search crews").fill("night runners");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.locator("tbody tr")).toContainText("200");
  await page.getByRole("link", { name: "My crew" }).click();
  await expect(page.getByText("Cipher")).toBeVisible();
  await page.screenshot({ path: "test-results/crew-mobile.png", fullPage: true });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("mission and crew previews paint raster tiles from the configured archive", async ({ page }) => {
  const assertPainted = async (selector: string) => {
    const canvas = page.locator(selector);
    await expect(canvas).toBeVisible();
    await expect.poll(() => canvas.evaluate((element: HTMLCanvasElement) => {
      const ctx = element.getContext("2d")!;
      return ctx.getImageData(element.width / 2, element.height / 2, 1, 1).data[3];
    }), { timeout: 10000 }).toBe(255);
  };

  await page.goto("/");
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await page.getByRole("button", { name: "Missions", exact: true }).click();
  await page.getByRole("button", { name: "Locate" }).first().click();
  await assertPainted("aside .location-image canvas");
  const mapCanvas = await page.locator(".maplibregl-canvas").elementHandle();
  await page.getByRole("link", { name: "View Mission" }).click();
  await assertPainted(".mission-location canvas");
  await assertPainted(".mission-backdrop canvas");
  await page.getByRole("link", { name: "Back to Map" }).click();
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  expect(await mapCanvas!.evaluate(el => el === document.querySelector(".maplibregl-canvas"))).toBe(true);
  await expect(page.locator(".atlas-loading")).toHaveCount(0);
  await page.goto("/crew");
  await assertPainted(".mission-backdrop canvas");
});

test("compact loader leaves the HUD visible until the map is ready", async ({ page }) => {
  let finish!: () => void;
  const pending = new Promise<void>(resolve => { finish = resolve; });
  await page.route("**/atlas-v1/manifest.json", async route => {
    await pending;
    await route.continue();
  });
  await page.goto("/");
  await expect(page.locator(".atlas-loading")).toContainText("Loading map");
  await expect(page.getByRole("button", { name: "Progress" })).toBeVisible();
  await page.screenshot({ path: "test-results/intro.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "test-results/intro-mobile.png" });
  finish();
  await expect(page.locator(".atlas-loading")).toBeHidden({ timeout: 15000 });
  await expect(page.getByRole("button", { name: "Progress" })).toBeVisible();
});
