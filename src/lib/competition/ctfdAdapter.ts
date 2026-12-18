import type {
  Chapter,
  CompetitionAdapter,
  MissionDetail,
  MissionSummary,
  Progress,
  SubmitResult,
} from "../../types/competition";

/**
 * Future CTFd Integration Adapter (deferred until backend phase).
 *
 * Contract notes for CTFd custom theme / plugin integration:
 * 1. Same-origin requests using the participant's CTFd session cookie + CSRF nonce.
 * 2. Server-side plugin enforces chapter eligibility on listing, detail, and flag submission.
 * 3. Map metadata (coordinates, territoryId, chapterId) is stored in a plugin config/table
 *    keyed by `ctfdChallengeId` so future challenge details never leak to the client.
 * 4. Dynamic scoring & hint deductions are reflected by refreshing the authoritative
 *    `/api/v1/vice-atlas/progress` snapshot after every submission.
 */
export class CtfdCompetitionAdapter implements CompetitionAdapter {
  private baseUrl: string;

  constructor(baseUrl = "/api/v1/vice-atlas") {
    this.baseUrl = baseUrl;
  }

  async getChapters(): Promise<Chapter[]> {
    const res = await fetch(`${this.baseUrl}/chapters`, { credentials: "same-origin" });
    if (!res.ok) throw new Error(`CTFd chapters fetch failed (${res.status})`);
    return (await res.json()) as Chapter[];
  }

  async getProgress(): Promise<Progress> {
    const res = await fetch(`${this.baseUrl}/progress`, { credentials: "same-origin" });
    if (!res.ok) throw new Error(`CTFd progress fetch failed (${res.status})`);
    return (await res.json()) as Progress;
  }

  async listAvailableMissions(): Promise<MissionSummary[]> {
    const res = await fetch(`${this.baseUrl}/missions`, { credentials: "same-origin" });
    if (!res.ok) throw new Error(`CTFd missions fetch failed (${res.status})`);
    return (await res.json()) as MissionSummary[];
  }

  async getMission(id: string): Promise<MissionDetail> {
    const res = await fetch(`${this.baseUrl}/missions/${encodeURIComponent(id)}`, {
      credentials: "same-origin",
    });
    if (!res.ok) throw new Error(`CTFd mission fetch failed (${res.status})`);
    return (await res.json()) as MissionDetail;
  }

  async submitFlag(id: string, submission: string): Promise<SubmitResult> {
    const csrfToken =
      document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? "";
    const res = await fetch(`${this.baseUrl}/missions/${encodeURIComponent(id)}/attempt`, {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "CSRF-Token": csrfToken,
      },
      body: JSON.stringify({ submission }),
    });
    if (!res.ok) {
      return {
        status: "rate_limited",
        message: `Server returned ${res.status}`,
      };
    }
    return (await res.json()) as SubmitResult;
  }
}

