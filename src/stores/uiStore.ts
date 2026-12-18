import { create } from "zustand";
import type { MapTheme, SavedCamera } from "../types/atlas";
import type { Category, ChapterId } from "../types/competition";

interface UIState {
  selectedMissionId: string | null;
  mapTheme: MapTheme;
  savedCamera: SavedCamera | null;
  isMissionListOpen: boolean;
  searchQuery: string;
  categoryFilter: Category | "all";
  statusFilter: "all" | "available" | "solved";
  pendingRevealChapters: ChapterId[];
  focusChapterRequest: ChapterId | null;

  setSelectedMissionId: (id: string | null) => void;
  setMapTheme: (theme: MapTheme) => void;
  toggleMapTheme: () => void;
  setSavedCamera: (camera: SavedCamera) => void;
  setMissionListOpen: (open: boolean) => void;
  setSearchQuery: (q: string) => void;
  setCategoryFilter: (cat: Category | "all") => void;
  setStatusFilter: (status: "all" | "available" | "solved") => void;
  queueRevealChapters: (chapters: ChapterId[]) => void;
  clearRevealChapters: () => void;
  requestFocusChapter: (chapterId: ChapterId | null) => void;
}

export const useUIStore = create<UIState>((set) => ({
  selectedMissionId: null,
  mapTheme: "night",
  savedCamera: null,
  isMissionListOpen: false,
  searchQuery: "",
  categoryFilter: "all",
  statusFilter: "all",
  pendingRevealChapters: [],
  focusChapterRequest: null,

  setSelectedMissionId: (selectedMissionId) => set({ selectedMissionId }),
  setMapTheme: (mapTheme) => set({ mapTheme }),
  toggleMapTheme: () =>
    set((s) => ({ mapTheme: s.mapTheme === "night" ? "day" : "night" })),
  setSavedCamera: (savedCamera) => set({ savedCamera }),
  setMissionListOpen: (isMissionListOpen) => set({ isMissionListOpen }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setCategoryFilter: (categoryFilter) => set({ categoryFilter }),
  setStatusFilter: (statusFilter) => set({ statusFilter }),
  queueRevealChapters: (chapters) =>
    set((s) => {
      if (chapters.length === 0) return s;
      const merged = Array.from(
        new Set([...s.pendingRevealChapters, ...chapters])
      ).sort((a, b) => a - b) as ChapterId[];
      return { pendingRevealChapters: merged };
    }),
  clearRevealChapters: () => set({ pendingRevealChapters: [] }),
  requestFocusChapter: (focusChapterRequest) => set({ focusChapterRequest }),
}));

