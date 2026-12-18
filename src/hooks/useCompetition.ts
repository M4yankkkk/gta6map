import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  competitionAdapter,
  getAcknowledgedChapter,
  setAcknowledgedChapter,
} from "../lib/competition/mockAdapter";
import { useUIStore } from "../stores/uiStore";
import type { ChapterId } from "../types/competition";

export const queryKeys = {
  chapters: ["chapters"] as const,
  progress: ["progress"] as const,
  missions: ["missions"] as const,
  mission: (id: string) => ["mission", id] as const,
};

export function useChapters() {
  return useQuery({
    queryKey: queryKeys.chapters,
    queryFn: () => competitionAdapter.getChapters(),
    staleTime: Infinity,
  });
}

export function useProgress() {
  return useQuery({
    queryKey: queryKeys.progress,
    queryFn: () => competitionAdapter.getProgress(),
    // A storage refresh can also change the local roster or rival standings.
    structuralSharing: false,
  });
}

export function useAvailableMissions() {
  return useQuery({
    queryKey: queryKeys.missions,
    queryFn: () => competitionAdapter.listAvailableMissions(),
  });
}

export function useMissionDetail(missionId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.mission(missionId ?? ""),
    queryFn: () => competitionAdapter.getMission(missionId!),
    enabled: Boolean(missionId),
    retry: false,
  });
}

export function useSubmitFlag(missionId: string) {
  const queryClient = useQueryClient();
  const queueRevealChapters = useUIStore((s) => s.queueRevealChapters);

  return useMutation({
    mutationFn: (submission: string) =>
      competitionAdapter.submitFlag(missionId, submission),
    onSuccess: async (result) => {
      if (result.status === "correct") {
        const ack = getAcknowledgedChapter();
        const unacked = result.newlyUnlockedChapters.filter((c) => c > ack);
        if (unacked.length > 0) {
          queueRevealChapters(unacked);
          setAcknowledgedChapter(unacked[unacked.length - 1] as ChapterId);
        }
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.progress }),
          queryClient.invalidateQueries({ queryKey: queryKeys.missions }),
          queryClient.invalidateQueries({ queryKey: queryKeys.mission(missionId) }),
        ]);
      }
    },
  });
}

export function useDemoControls() {
  const queryClient = useQueryClient();
  const setSelectedMissionId = useUIStore((s) => s.setSelectedMissionId);
  const clearRevealChapters = useUIStore((s) => s.clearRevealChapters);
  const requestFocusChapter = useUIStore((s) => s.requestFocusChapter);

  const refreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.progress }),
      queryClient.invalidateQueries({ queryKey: queryKeys.missions }),
    ]);
  };

  return {
    reset: async () => {
      await competitionAdapter.resetProgress();
      setSelectedMissionId(null);
      clearRevealChapters();
      await refreshAll();
      requestFocusChapter(1);
    },
    setRP: async (rp: number) => {
      const next = await competitionAdapter.setDemoRP(rp);
      await refreshAll();
      requestFocusChapter(next.highestUnlockedChapter);
    },
    setChapter: async (chapterId: ChapterId) => {
      await competitionAdapter.setDemoChapter(chapterId);
      await refreshAll();
      requestFocusChapter(chapterId);
    },
  };
}

