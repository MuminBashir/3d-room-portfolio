"use client";
import { create } from "zustand";
import type { PanelId } from "./content";

export type Quality = "auto" | "high" | "low";

type State = {
  // settings
  quality: Quality;
  resolvedQuality: "high" | "low";
  reducedMotion: boolean;
  systemReducedMotion: boolean;
  sound: boolean; // sound effects
  musicMuted: boolean;
  webgl: boolean;
  isMobile: boolean;

  // room
  panel: PanelId | null; // which object is open (camera focuses it)
  hovered: PanelId | null;
  intro: boolean; // welcome card visible
  project: string | null; // selected project inside the projects panel
  station: string | null; // selected role inside the experience panel
  figure: string | null; // figure looked at on the anime shelf
  skill: string | null; // selected technology (skill module)
  rackUnit: string | null; // open drawer in the server rack (skill group id)
  clockFocus: boolean; // zoomed in on the wall clock
  aboutFlipped: boolean; // portrait turned to show its back
  cert: string | null; // certificate being held
  cardPicked: boolean; // business card picked up
  deskLamp: boolean;
  floorLamp: boolean;
  bedLamp: boolean;
  curtainsClosed: boolean;
  binUp: boolean; // the dustbin is standing (the cat knocks it over)
  dragging: boolean; // a 3D drag is in progress (orbit controls pause)

  // UI
  paletteOpen: boolean;
  shortcutsOpen: boolean;
  settingsOpen: boolean;
  toast: string | null;

  set: (p: Partial<State>) => void;
  showToast: (msg: string) => void;
  closeTop: () => boolean;
};

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useStore = create<State>((set, get) => ({
  quality: "auto",
  resolvedQuality: "high",
  reducedMotion: false,
  systemReducedMotion: false,
  sound: true,
  musicMuted: false,
  webgl: true,
  isMobile: false,

  panel: null,
  hovered: null,
  intro: true,
  project: null,
  station: null,
  figure: null,
  skill: null,
  rackUnit: null,
  clockFocus: false,
  aboutFlipped: false,
  cert: null,
  cardPicked: false,
  deskLamp: true,
  floorLamp: false, // off unless you pull its cord
  bedLamp: true,
  curtainsClosed: false,
  binUp: true,
  dragging: false,

  paletteOpen: false,
  shortcutsOpen: false,
  settingsOpen: false,
  toast: null,

  set: (p) => set(p),
  showToast: (msg) => {
    clearTimeout(toastTimer);
    set({ toast: msg });
    toastTimer = setTimeout(() => set({ toast: null }), 2600);
  },
  /** Escape: closes the top-most layer. Returns true if something closed. */
  closeTop: () => {
    const s = get();
    if (s.paletteOpen) return set({ paletteOpen: false }), true;
    if (s.shortcutsOpen) return set({ shortcutsOpen: false }), true;
    if (s.settingsOpen) return set({ settingsOpen: false }), true;
    if (s.panel === "projects" && s.project) return set({ project: null }), true;
    if (s.panel === "skills" && s.rackUnit) return set({ rackUnit: null, skill: null }), true;
    if (s.panel === "education" && s.cert) return set({ cert: null }), true;
    if (s.panel === "contact" && s.cardPicked) return set({ cardPicked: false }), true;
    if (s.panel === "figures" && s.figure) return set({ figure: null }), true;
    if (s.clockFocus) return set({ clockFocus: false }), true;
    if (s.panel) return set({ panel: null }), true;
    if (s.intro) return set({ intro: false }), true;
    return false;
  },
}));
