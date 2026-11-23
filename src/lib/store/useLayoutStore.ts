"use client";

import { create } from "zustand";

interface LayoutState {
  showOwnerHeader: boolean;
  setShowOwnerHeader: (show: boolean) => void;
}

export const useLayoutStore = create<LayoutState>((set) => ({
  showOwnerHeader: true,
  setShowOwnerHeader: (show: boolean) => set({ showOwnerHeader: show }),
}));