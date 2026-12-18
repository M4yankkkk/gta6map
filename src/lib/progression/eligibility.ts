import type { Chapter, ChapterId } from "../../types/competition";

/**
 * Computes the highest unlocked chapter sequentially.
 * Never relocks previously unlocked chapters even if current RP is lower.
 */
export function computeHighestUnlockedChapter(
  currentHighest: ChapterId,
  totalRP: number,
  chapters: Chapter[]
): ChapterId {
  const sorted = [...chapters].sort((a, b) => a.id - b.id);
  let highest: ChapterId = currentHighest;

  for (const ch of sorted) {
    if (ch.id <= highest) continue;
    // Sequential gate: can only unlock chapter N if chapter N-1 is reached and minRP is met
    if (ch.id === highest + 1 && totalRP >= ch.minRP) {
      highest = ch.id;
    } else {
      break;
    }
  }
  return highest;
}

/**
 * Returns newly unlocked chapter IDs in ascending order.
 */
export function getNewlyUnlockedChapters(
  previousChapter: ChapterId,
  nextChapter: ChapterId
): ChapterId[] {
  const unlocked: ChapterId[] = [];
  for (let c = previousChapter + 1; c <= nextChapter; c++) {
    unlocked.push(c as ChapterId);
  }
  return unlocked;
}

export interface NextChapterProgress {
  nextChapter: Chapter | null;
  remainingRP: number;
  percent: number;
}

export function getNextChapterProgress(
  highestUnlocked: ChapterId,
  totalRP: number,
  chapters: Chapter[]
): NextChapterProgress {
  const sorted = [...chapters].sort((a, b) => a.id - b.id);
  const current = sorted.find((c) => c.id === highestUnlocked);
  const next = sorted.find((c) => c.id === highestUnlocked + 1) ?? null;

  if (!next) {
    return {
      nextChapter: null,
      remainingRP: 0,
      percent: 100,
    };
  }

  const floorRP = current?.minRP ?? 0;
  const span = Math.max(1, next.minRP - floorRP);
  const earned = Math.max(0, totalRP - floorRP);
  const remainingRP = Math.max(0, next.minRP - totalRP);
  const percent = Math.min(100, Math.round((earned / span) * 100));

  return { nextChapter: next, remainingRP, percent };
}

export function isMissionEligible(
  missionChapterId: ChapterId,
  highestUnlocked: ChapterId
): boolean {
  return missionChapterId <= highestUnlocked;
}

