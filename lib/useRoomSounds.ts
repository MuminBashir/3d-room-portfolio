"use client";
import { useEffect } from "react";
import { useStore } from "./store";
import { musicMuted, setMusicMuted, setSfxEnabled, sfx, startMusic, stopMusic, unlockAudioOnGesture } from "./audio";

/** Plays the sound that fits each room interaction, driven by state changes, and runs the background music. */
export function useRoomSounds() {
  useEffect(() => {
    useStore.getState().set({ musicMuted: musicMuted() });
    const offUnlock = unlockAudioOnGesture();
    startMusic();

    const unsub = useStore.subscribe((s, p) => {
      if (s.sound !== p.sound) setSfxEnabled(s.sound);
      if (s.musicMuted !== p.musicMuted) setMusicMuted(s.musicMuted);

      // objects
      if (s.panel !== p.panel) {
        if (p.panel === "skills") sfx("rackClose");
        if (s.panel === "skills") sfx("rackOpen");
        else if (s.panel) sfx("open");
      }
      // project folders
      if (s.project !== p.project && (s.panel === "projects" || p.panel === "projects")) {
        if (!p.project && s.project) sfx("folderOpen");
        else if (p.project && !s.project) sfx("folderClose");
        else if (s.project) sfx("pageFlip");
      }
      // rack drawers and modules
      if (s.rackUnit !== p.rackUnit) {
        if (s.rackUnit) sfx("drawerOut");
        else if (s.panel === "skills") sfx("drawerIn");
      }
      if (s.skill && s.skill !== p.skill && s.panel === "skills") sfx("module");
      // certificates
      if (s.cert !== p.cert && (s.panel === "education" || p.panel === "education")) sfx(s.cert ? "notePick" : "notePlace");
      if (p.panel === "education" && s.panel !== "education" && s.cert) useStore.getState().set({ cert: null });
      // business card
      if (s.cardPicked !== p.cardPicked && (s.panel === "contact" || p.panel === "contact")) sfx(s.cardPicked ? "notePick" : "notePlace");
      if (p.panel === "contact" && s.panel !== "contact" && s.cardPicked) useStore.getState().set({ cardPicked: false });
      // anime shelf
      if (s.figure !== p.figure && s.panel === "figures") sfx(s.figure ? "module" : "click");
      if (p.panel === "figures" && s.panel !== "figures" && s.figure) useStore.getState().set({ figure: null });
      // curtains
      if (s.curtainsClosed !== p.curtainsClosed) sfx(s.curtainsClosed ? "curtainClose" : "curtainOpen");
      // lamps
      if (s.deskLamp !== p.deskLamp || s.floorLamp !== p.floorLamp || s.bedLamp !== p.bedLamp) sfx("switch");
      // portrait flip
      if (s.aboutFlipped !== p.aboutFlipped && s.panel === "about") sfx("paper");
      if (p.panel === "about" && s.panel !== "about" && s.aboutFlipped) useStore.getState().set({ aboutFlipped: false });
      // career board notes
      if (s.station !== p.station && (s.panel === "experience" || p.panel === "experience")) {
        if (s.station) sfx("notePick");
        else sfx("notePlace");
      }
    });

    return () => {
      unsub();
      offUnlock();
      stopMusic();
    };
  }, []);
}
