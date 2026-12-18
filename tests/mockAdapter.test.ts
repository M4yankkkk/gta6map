import { beforeEach, describe, expect, it } from "vitest";
import {
  MockCompetitionAdapter,
  UnavailableMissionError,
} from "../src/lib/competition/mockAdapter";

describe("MockCompetitionAdapter", () => {
  let adapter: MockCompetitionAdapter;

  beforeEach(async () => {
    localStorage.clear();
    adapter = new MockCompetitionAdapter({ latencyMs: 10 });
    await adapter.resetProgress();
  });

  it("starts at Chapter I, 0 RP, and lists only Chapter I missions", async () => {
    const progress = await adapter.getProgress();
    expect(progress.totalRP).toBe(0);
    expect(progress.highestUnlockedChapter).toBe(1);

    const missions = await adapter.listAvailableMissions();
    expect(missions).toHaveLength(4);
    expect(missions.every((m) => m.chapterId === 1)).toBe(true);
  });

  it("rejects future missions without leaking details", async () => {
    await expect(adapter.getMission("ch2-01")).rejects.toBeInstanceOf(
      UnavailableMissionError
    );
    await expect(adapter.getMission("nonexistent")).rejects.toBeInstanceOf(
      UnavailableMissionError
    );
  });

  it("does not award RP on incorrect submission", async () => {
    const res = await adapter.submitFlag("ch1-01", "DEMO{wrong}");
    expect(res.status).toBe("incorrect");
    const progress = await adapter.getProgress();
    expect(progress.totalRP).toBe(0);
  });

  it("awards RP once and blocks duplicate and concurrent submissions", async () => {
    const [r1, r2] = await Promise.all([
      adapter.submitFlag("ch1-01", "DEMO{solve}"),
      adapter.submitFlag("ch1-01", "DEMO{solve}"),
    ]);
    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual(["correct", "rate_limited"]);

    const r3 = await adapter.submitFlag("ch1-01", "DEMO{solve}");
    expect(r3.status).toBe("already_solved");

    const progress = await adapter.getProgress();
    expect(progress.totalRP).toBe(100);
  });

  it("unlocks Chapter II upon reaching 300 RP and resets cleanly", async () => {
    await adapter.submitFlag("ch1-01", "DEMO{ch1-01}");
    await adapter.submitFlag("ch1-02", "DEMO{solve}");
    const r3 = await adapter.submitFlag("ch1-03", "DEMO{solve}");

    expect(r3.status).toBe("correct");
    if (r3.status === "correct") {
      expect(r3.progress.totalRP).toBe(350);
      expect(r3.progress.highestUnlockedChapter).toBe(2);
      expect(r3.newlyUnlockedChapters).toEqual([2]);
    }

    const available = await adapter.listAvailableMissions();
    expect(available).toHaveLength(9);

    const reset = await adapter.resetProgress();
    expect(reset.totalRP).toBe(0);
    expect(reset.highestUnlockedChapter).toBe(1);
  });

  it("marks campaignComplete when final operation ch6-05 is solved", async () => {
    await adapter.setDemoChapter(6);
    const res = await adapter.submitFlag("ch6-05", "DEMO{solve}");
    expect(res.status).toBe("correct");
    if (res.status === "correct") {
      expect(res.progress.campaignComplete).toBe(true);
    }
  });
});

