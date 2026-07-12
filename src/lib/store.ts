"use client";

import { create } from "zustand";

export type ViewId =
  | "home"
  | "how-it-works"
  | "community"
  | "videos"
  | "salary-proof"
  | "video-proof"
  | "about"
  | "contact"
  | "login"
  | "signup"
  | "profile"
  | "admin";

interface AppState {
  currentView: ViewId;
  previousView: ViewId;
  adminTab: string;
  setView: (view: ViewId) => void;
  setAdminTab: (tab: string) => void;
  goBack: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  currentView: "home",
  previousView: "home",
  adminTab: "dashboard",
  setView: (view) =>
    set((state) => ({
      previousView: state.currentView,
      currentView: view,
    })),
  setAdminTab: (tab) => set({ adminTab: tab }),
  goBack: () =>
    set((state) => ({
      currentView: state.previousView,
      previousView: state.currentView,
    })),
}));

// Hash-based routing sync
export function initHashRouting() {
  if (typeof window === "undefined") return;

  const { setView } = useAppStore.getState();

  // Read initial hash — supports "community?post=xxx" format
  const fullHash = window.location.hash.replace("#", "");
  const hash = fullHash.split("?")[0] as ViewId;
  const validViews: ViewId[] = [
    "home", "how-it-works", "community", "videos", "salary-proof",
    "video-proof", "about", "contact",
    "login", "signup", "profile", "admin",
  ];
  if (validViews.includes(hash)) {
    setView(hash);
  }

  // Listen to hash changes
  window.addEventListener("hashchange", () => {
    const rawHash = window.location.hash.replace("#", "");
    const newHash = rawHash.split("?")[0] as ViewId;
    if (validViews.includes(newHash)) {
      setView(newHash);
    } else if (rawHash === "" || rawHash.split("?")[0] === "") {
      setView("home");
    }
  });
}

export function navigateTo(view: ViewId) {
  if (typeof window !== "undefined") {
    window.location.hash = view;
    // Also scroll to top
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  useAppStore.getState().setView(view);
}
