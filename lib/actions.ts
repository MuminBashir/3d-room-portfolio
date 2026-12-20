"use client";
import { groupOf, profile, type PanelId } from "./content";
import { useStore } from "./store";
import { sfx } from "./audio";

/** UI sound for button presses. Object/drawer/folder sounds are played from state changes (useRoomSounds). */
export function blip(kind: "hover" | "click" | "open" = "click") {
  if (kind === "click" && useStore.getState().sound) sfx("click");
}

/** Open one of the room's objects (camera flies to it and its panel opens). */
export function openPanel(id: PanelId | null) {
  if (id) blip("open");
  useStore.getState().set({ panel: id, clockFocus: false, intro: false, settingsOpen: false });
}

export async function openResume() {
  const { showToast } = useStore.getState();
  try {
    const res = await fetch(profile.resumePath, { method: "HEAD" });
    if (res.ok) {
      window.open(profile.resumePath, "_blank", "noopener");
      return true;
    }
  } catch {
    /* fall through */
  }
  showToast("Resume PDF not published yet — add it at public/resume/mumin-bashir-resume.pdf");
  return false;
}

export async function copyEmail() {
  const { showToast } = useStore.getState();
  try {
    await navigator.clipboard.writeText(profile.email);
    showToast(`Copied ${profile.email}`);
  } catch {
    showToast(`Email: ${profile.email}`);
  }
  blip("click");
}

/** Go to the server rack with this technology's drawer pulled out and its module selected. */
export function showTech(tech: string) {
  blip("open");
  useStore.getState().set({ panel: "skills", rackUnit: groupOf(tech)?.id ?? null, skill: tech, intro: false, settingsOpen: false });
}
