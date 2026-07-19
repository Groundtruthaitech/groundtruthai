import { create } from "zustand";
import type { AuthUser } from "../lib/authProvider";
import type { ScanState, ViewId } from "../types";

interface MissionStore {
  currentView: ViewId;
  scanState: ScanState;
  scanStep: number;
  selectedHexId: string | null;
  selectedExpertId: string | null;
  secureMode: boolean;
  isAuthorized: boolean;
  isAuthenticated: boolean;
  user: AuthUser | null;
  focusedPatchIds: string[];
  focusSequence: number;
  terrainProfileHeights: number[];
  terrainProfileLabel: string;
  terrainProfileSequence: number;
  shatteredExpertId: string | null;
  setView: (view: ViewId) => void;
  setScanState: (state: ScanState) => void;
  setScanStep: (step: number) => void;
  beginScan: () => void;
  returnToIdle: () => void;
  selectHex: (id: string | null) => void;
  selectExpert: (id: string | null) => void;
  setSecureMode: (enabled: boolean) => void;
  setAuthorized: (enabled: boolean) => void;
  setAuthSession: (user: AuthUser | null) => void;
  setFocusedPatches: (ids: string[]) => void;
  clearFocusedPatches: () => void;
  setTerrainProfile: (heights: number[], label: string) => void;
  setShatteredExpert: (id: string | null) => void;
}

export const useMissionStore = create<MissionStore>((set) => ({
  currentView: "overview",
  scanState: "idle",
  scanStep: 0,
  selectedHexId: null,
  selectedExpertId: null,
  secureMode: true,
  isAuthorized: false,
  isAuthenticated: false,
  user: null,
  focusedPatchIds: [],
  focusSequence: 0,
  terrainProfileHeights: [],
  terrainProfileLabel: "generic mission mesh",
  terrainProfileSequence: 0,
  shatteredExpertId: null,
  setView: (view) => set({ currentView: view }),
  setScanState: (state) => set({ scanState: state }),
  setScanStep: (step) => set({ scanStep: step }),
  beginScan: () => set({ currentView: "live", scanState: "scanning", scanStep: 0 }),
  returnToIdle: () => set({ scanState: "idle", scanStep: 0 }),
  selectHex: (id) => set({ selectedHexId: id }),
  selectExpert: (id) => set({ selectedExpertId: id }),
  setSecureMode: (enabled) => set({ secureMode: enabled }),
  setAuthorized: (enabled) => set({ isAuthorized: enabled }),
  setAuthSession: (user) =>
    set({
      user,
      isAuthenticated: Boolean(user),
      isAuthorized: Boolean(user),
      secureMode: true
    }),
  setFocusedPatches: (ids) =>
    set((state) => ({
      focusedPatchIds: ids,
      selectedHexId: ids[0] ?? state.selectedHexId,
      focusSequence: state.focusSequence + 1
    })),
  clearFocusedPatches: () => set({ focusedPatchIds: [] }),
  setTerrainProfile: (heights, label) =>
    set((state) => ({
      terrainProfileHeights: heights,
      terrainProfileLabel: label,
      terrainProfileSequence: state.terrainProfileSequence + 1
    })),
  setShatteredExpert: (id) => set({ shatteredExpertId: id })
}));
