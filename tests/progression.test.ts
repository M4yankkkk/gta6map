import { describe, expect, it } from "vitest";
import chaptersRaw from "../src/data/chapters.json";
import {
  computeHighestUnlockedChapter,
  getNewlyUnlockedChapters,
  getNextChapterProgress,
} from "../src/lib/progression/eligibility";
import type { Chapter } from "../src/types/competition";

const chapters = chaptersRaw as Chapter[];

describe("Chapter progression rules", () => {
  it("keeps Chapter I at 299 RP and unlocks Chapter II at 300 RP", () => {
    expect(computeHighestUnlockedChapter(1, 0, chapters)).toBe(1);
    expect(computeHighestUnlockedChapter(1, 299, chapters)).toBe(1);
    expect(computeHighestUnlockedChapter(1, 300, chapters)).toBe(2);
    expect(computeHighestUnlockedChapter(1, 350, chapters)).toBe(2);
  });

  it("tests boundary values around all six chapter thresholds", () => {
    expect(computeHighestUnlockedChapter(2, 749, chapters)).toBe(2);
    expect(computeHighestUnlockedChapter(2, 750, chapters)).toBe(3);
    expect(computeHighestUnlockedChapter(3, 1499, chapters)).toBe(3);
    expect(computeHighestUnlockedChapter(3, 1500, chapters)).toBe(4);
    expect(computeHighestUnlockedChapter(4, 2299, chapters)).toBe(4);
    expect(computeHighestUnlockedChapter(4, 2300, chapters)).toBe(5);
    expect(computeHighestUnlockedChapter(5, 3199, chapters)).toBe(5);
    expect(computeHighestUnlockedChapter(5, 3200, chapters)).toBe(6);
  });

  it("handles multi-threshold jumps sequentially", () => {
    const next = computeHighestUnlockedChapter(1, 1600, chapters);
    expect(next).toBe(4);
    expect(getNewlyUnlockedChapters(1, next)).toEqual([2, 3, 4]);
  });

  it("never relocks previously unlocked chapters", () => {
    expect(computeHighestUnlockedChapter(4, 100, chapters)).toBe(4);
  });

  it("computes remaining RP and percentage to next threshold", () => {
    const info = getNextChapterProgress(1, 150, chapters);
    expect(info.nextChapter?.id).toBe(2);
    expect(info.remainingRP).toBe(150);
    expect(info.percent).toBe(50);

    const maxInfo = getNextChapterProgress(6, 5000, chapters);
    expect(maxInfo.nextChapter).toBeNull();
    expect(maxInfo.remainingRP).toBe(0);
    expect(maxInfo.percent).toBe(100);
  });
});

