import { activePlayer, crewKey, directory } from "./demoAccounts";
import chaptersRaw from "../../data/chapters.json";
import missionsRaw from "../../data/missions.mock.json";
import { FINAL_MISSION_ID, SEED_PROGRESS } from "../../data/seedProgress";
import type {
  Chapter,
  ChapterId,
  CompetitionAdapter,
  MissionDetail,
  MissionSummary,
  Progress,
  SubmitResult,
} from "../../types/competition";
import {
  computeHighestUnlockedChapter,
  getNewlyUnlockedChapters,
  isMissionEligible,
} from "../progression/eligibility";

export const DEMO_STORAGE_KEY = "vice-city-ctf.demo-progress.v1";
export const DEMO_ACK_KEY = "vice-city-ctf.demo-ack-chapter.v1";

export class UnavailableMissionError extends Error {
  constructor(message = "Mission is unavailable or in classified territory.") {
    super(message);
    this.name = "UnavailableMissionError";
  }
}

const CHAPTERS: Chapter[] = chaptersRaw as Chapter[];
const ALL_MISSIONS: Omit<MissionDetail, "solved">[] =
  missionsRaw as Omit<MissionDetail, "solved">[];

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function readStoredProgress(crewId = activePlayer()?.crewId): Progress {
  const crew = crewId ? directory().crews.find(c => c.id === crewId) : undefined;
  const seed = { ...SEED_PROGRESS, crewId: crew?.id ?? SEED_PROGRESS.crewId,
    crewName: crew?.name ?? SEED_PROGRESS.crewName, solvedMissionIds: [] };
  try {
    const raw = localStorage.getItem(crewKey(DEMO_STORAGE_KEY, crewId));
    if (!raw) return seed;
    const parsed = JSON.parse(raw) as Partial<Progress>;
    return {
      crewId: parsed.crewId ?? seed.crewId,
      crewName: parsed.crewName ?? seed.crewName,
      totalRP: typeof parsed.totalRP === "number" ? parsed.totalRP : 0,
      highestUnlockedChapter:
        parsed.highestUnlockedChapter &&
        parsed.highestUnlockedChapter >= 1 &&
        parsed.highestUnlockedChapter <= 6
          ? parsed.highestUnlockedChapter
          : 1,
      solvedMissionIds: Array.isArray(parsed.solvedMissionIds)
        ? parsed.solvedMissionIds
        : [],
      solvedBy: parsed.solvedBy ?? {},
      campaignComplete: Boolean(parsed.campaignComplete),
      finalMissionId: parsed.finalMissionId ?? FINAL_MISSION_ID,
    };
  } catch {
    return seed;
  }
}

function writeStoredProgress(progress: Progress): void {
  try {
    localStorage.setItem(crewKey(DEMO_STORAGE_KEY), JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors in restricted contexts
  }
}

export function getAcknowledgedChapter(): ChapterId {
  try {
    const raw = localStorage.getItem(crewKey(DEMO_ACK_KEY));
    const num = Number(raw);
    if (num >= 1 && num <= 6) return num as ChapterId;
  } catch {
    // Ignore
  }
  return 1;
}

export function setAcknowledgedChapter(chapterId: ChapterId): void {
  try {
    localStorage.setItem(crewKey(DEMO_ACK_KEY), String(chapterId));
  } catch {
    // Ignore
  }
}

export class MockCompetitionAdapter implements CompetitionAdapter {
  private inFlightMissionIds = new Set<string>();
  private latencyMs: number;

  constructor(options?: { latencyMs?: number }) {
    this.latencyMs = options?.latencyMs ?? 120;
  }

  async getChapters(): Promise<Chapter[]> {
    return CHAPTERS;
  }

  async getProgress(): Promise<Progress> {
    if (this.latencyMs > 0) await delay(Math.min(60, this.latencyMs));
    return readStoredProgress();
  }

  async listAvailableMissions(): Promise<MissionSummary[]> {
    if (this.latencyMs > 0) await delay(Math.min(60, this.latencyMs));
    const progress = readStoredProgress();
    const solvedSet = new Set(progress.solvedMissionIds);

    return ALL_MISSIONS.filter((m) =>
      isMissionEligible(m.chapterId, progress.highestUnlockedChapter)
    ).map((m) => ({
      id: m.id,
      ctfdChallengeId: m.ctfdChallengeId,
      chapterId: m.chapterId,
      territoryId: m.territoryId,
      districtName: m.districtName,
      title: m.title,
      category: m.category,
      difficulty: m.difficulty,
      points: m.points,
      briefing: m.briefing,
      position: m.position,
      solved: solvedSet.has(m.id),
      isFinale: m.isFinale,
    }));
  }

  async getMission(id: string): Promise<MissionDetail> {
    if (this.latencyMs > 0) await delay(Math.min(60, this.latencyMs));
    const progress = readStoredProgress();
    const mission = ALL_MISSIONS.find((m) => m.id === id);
    if (!mission || !isMissionEligible(mission.chapterId, progress.highestUnlockedChapter)) {
      throw new UnavailableMissionError();
    }
    return {
      ...mission,
      solved: progress.solvedMissionIds.includes(mission.id),
    };
  }

  async submitFlag(id: string, submission: string): Promise<SubmitResult> {
    if (this.inFlightMissionIds.has(id)) {
      return {
        status: "rate_limited",
        message: "Submission already in progress for this mission.",
      };
    }

    this.inFlightMissionIds.add(id);
    try {
      if (this.latencyMs > 0) await delay(this.latencyMs);
      const progress = readStoredProgress();
      const mission = ALL_MISSIONS.find((m) => m.id === id);

      if (!mission || !isMissionEligible(mission.chapterId, progress.highestUnlockedChapter)) {
        return {
          status: "locked",
          message: "Mission is locked or unavailable.",
        };
      }

      if (progress.solvedMissionIds.includes(mission.id)) {
        return {
          status: "already_solved",
          message: "Mission already solved. Duplicate submissions do not award RP.",
        };
      }

      const trimmed = submission.trim();
      const acceptedFlags = new Set(["DEMO{solve}", `DEMO{${mission.id}}`]);
      if (!acceptedFlags.has(trimmed)) {
        return {
          status: "incorrect",
          message: "Incorrect flag. In demo mode, use DEMO{solve} or DEMO{" + mission.id + "}.",
        };
      }

      const nextSolved = [...progress.solvedMissionIds, mission.id];
      const nextRP = progress.totalRP + mission.points;
      const nextChapter = computeHighestUnlockedChapter(
        progress.highestUnlockedChapter,
        nextRP,
        CHAPTERS
      );
      const newlyUnlockedChapters = getNewlyUnlockedChapters(
        progress.highestUnlockedChapter,
        nextChapter
      );
      const nextProgress: Progress = {
        ...progress,
        totalRP: nextRP,
        highestUnlockedChapter: nextChapter,
        solvedMissionIds: nextSolved,
        solvedBy: { ...progress.solvedBy, [mission.id]: activePlayer()?.name ?? "Guest" },
        campaignComplete:
          progress.campaignComplete || mission.id === progress.finalMissionId,
      };

      writeStoredProgress(nextProgress);
      return {
        status: "correct",
        progress: nextProgress,
        pointsAwarded: mission.points,
        newlyUnlockedChapters,
      };
    } finally {
      this.inFlightMissionIds.delete(id);
    }
  }

  // Dev/Demo-only controls
  async resetProgress(): Promise<Progress> {
    const { crewId, crewName } = readStoredProgress();
    const fresh: Progress = { ...SEED_PROGRESS, crewId, crewName, solvedMissionIds: [] };
    writeStoredProgress(fresh);
    setAcknowledgedChapter(1);
    return fresh;
  }

  async setDemoRP(rp: number): Promise<Progress> {
    const progress = readStoredProgress();
    const clampedRP = Math.max(0, Math.round(rp));
    const nextChapter = computeHighestUnlockedChapter(
      progress.highestUnlockedChapter,
      clampedRP,
      CHAPTERS
    );
    const next: Progress = {
      ...progress,
      totalRP: clampedRP,
      highestUnlockedChapter: nextChapter,
    };
    writeStoredProgress(next);
    return next;
  }

  async setDemoChapter(chapterId: ChapterId): Promise<Progress> {
    const target = CHAPTERS.find((c) => c.id === chapterId);
    const minRP = target?.minRP ?? 0;
    const progress = readStoredProgress();
    const next: Progress = {
      ...progress,
      totalRP: Math.max(progress.totalRP, minRP),
      highestUnlockedChapter: chapterId,
    };
    writeStoredProgress(next);
    setAcknowledgedChapter(chapterId);
    return next;
  }
}

export const competitionAdapter = new MockCompetitionAdapter();

