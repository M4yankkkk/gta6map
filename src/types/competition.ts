import type { MapPosition } from "./atlas";

export type ChapterId = 1 | 2 | 3 | 4 | 5 | 6;

export type Category =
  | "web"
  | "crypto"
  | "forensics"
  | "rev"
  | "pwn"
  | "osint"
  | "misc";

export type Difficulty = "easy" | "medium" | "hard" | "expert";

export interface Chapter {
  id: ChapterId;
  romanNumeral: "I" | "II" | "III" | "IV" | "V" | "VI";
  title: string;
  regionName: string;
  introduction: string;
  minRP: number;
  territoryIds: string[];
  focusBounds: [[number, number], [number, number]];
  accentColor: string;
}

export interface MissionSummary {
  id: string;
  ctfdChallengeId?: number;
  chapterId: ChapterId;
  territoryId: string;
  districtName: string;
  title: string;
  category: Category;
  difficulty: Difficulty;
  points: number;
  briefing: string;
  position: MapPosition;
  solved: boolean;
  isFinale?: boolean;
}

export interface MissionHint {
  id: string;
  title: string;
  content?: string;
  cost?: number;
}

export interface MissionAttachment {
  id: string;
  name: string;
  url: string;
  sizeLabel?: string;
  previewContent?: string;
}

export interface MissionDetail extends MissionSummary {
  description: string;
  hints: MissionHint[];
  attachments: MissionAttachment[];
  connectionInfo?: string;
}

export interface Progress {
  crewId: string;
  crewName: string;
  totalRP: number;
  highestUnlockedChapter: ChapterId;
  solvedMissionIds: string[];
  solvedBy?: Record<string, string>;
  campaignComplete: boolean;
  finalMissionId: string;
}

export type SubmitResult =
  | {
      status: "correct";
      progress: Progress;
      pointsAwarded: number;
      newlyUnlockedChapters: ChapterId[];
    }
  | {
      status: "incorrect" | "already_solved" | "locked" | "rate_limited";
      message: string;
    };

export interface CompetitionAdapter {
  getChapters(): Promise<Chapter[]>;
  getProgress(): Promise<Progress>;
  listAvailableMissions(): Promise<MissionSummary[]>;
  getMission(id: string): Promise<MissionDetail>;
  submitFlag(id: string, submission: string): Promise<SubmitResult>;
}

