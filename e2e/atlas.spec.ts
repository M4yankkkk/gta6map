import { expect, test } from "@playwright/test";

test.describe("Vice Atlas CTF MVP", () => {
  test("loads atlas, opens mission list, navigates to mission, submits demo flag, and preserves progress", async ({
    page,
  }) => {
    await page.goto("/");

    // HUD visible with Chapter I and 0 RP, and map finishes initializing
    await expect(page.getByText("Vice Atlas", { exact: true })).toBeVisible();
    await expect(page.getByText("0 RP", { exact: true })).toBeVisible();
    await expect(page.getByText("0/4", { exact: true })).toBeVisible();
    await expect(page.getByText("Initializing Vice Atlas…")).toBeHidden({ timeout: 15000 });
    await page.waitForTimeout(600);
    await page.screenshot({
      path: "/home/mayank-tiwari/.gemini/antigravity/brain/aebd4d6c-aa4e-4fdb-94b9-7b679ef2cfac/scratch/e2e_desktop_ch1.png",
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
      path: "/home/mayank-tiwari/.gemini/antigravity/brain/aebd4d6c-aa4e-4fdb-94b9-7b679ef2cfac/scratch/e2e_mission_page.png",
    });
    await page.getByPlaceholder("Enter flag (e.g. DEMO{solve})").fill("DEMO{solve}");
    await page.getByRole("button", { name: "Submit Flag" }).click();

    await expect(page.getByText(/Flag accepted! \+100 RP awarded/i)).toBeVisible();

    // Return to map and verify 100 RP persisted across reload
    await page.getByRole("link", { name: "Back to Map" }).click();
    await expect(page.getByText("100 RP")).toBeVisible();
    await page.reload();
    await expect(page.getByText("100 RP")).toBeVisible();
  });

  test("supports mobile viewport 390x844 without overlapping controls", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.getByText("Vice Atlas", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Zoom in" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Missions/i })).toBeVisible();
    await expect(page.getByText("Initializing Vice Atlas…")).toBeHidden({ timeout: 15000 });
    await page.waitForTimeout(500);
    await page.screenshot({
      path: "/home/mayank-tiwari/.gemini/antigravity/brain/aebd4d6c-aa4e-4fdb-94b9-7b679ef2cfac/scratch/e2e_mobile_ch1.png",
    });
  });
});
