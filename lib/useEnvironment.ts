"use client";
import { useEffect } from "react";
import { useStore } from "./store";

function detectWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Detects WebGL, device class, reduced-motion preference and resolves the quality setting. */
export function useEnvironment() {
  const reduced = useStore((s) => s.reducedMotion);

  useEffect(() => {
    const set = useStore.getState().set;
    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mqMobile = window.matchMedia("(max-width: 767px)");
    const apply = () => {
      const s = useStore.getState();
      const isMobile = mqMobile.matches;
      const lowEnd = (navigator.hardwareConcurrency ?? 8) <= 4;
      set({
        isMobile,
        systemReducedMotion: mqMotion.matches,
        resolvedQuality: s.quality === "auto" ? (isMobile || lowEnd ? "low" : "high") : s.quality,
      });
    };
    const onMotion = () => {
      set({ reducedMotion: mqMotion.matches });
      apply();
    };
    set({ webgl: detectWebGL(), reducedMotion: mqMotion.matches });
    apply();
    mqMobile.addEventListener("change", apply);
    mqMotion.addEventListener("change", onMotion);
    const unsub = useStore.subscribe((s, prev) => {
      if (s.quality !== prev.quality) apply();
    });
    return () => {
      mqMobile.removeEventListener("change", apply);
      mqMotion.removeEventListener("change", onMotion);
      unsub();
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", reduced);
  }, [reduced]);
}
