"use client";
import { useEffect } from "react";
import * as THREE from "three";
import { create } from "zustand";

/**
 * The room's clock: real India Standard Time plus an offset you set by dragging
 * the clock hands. The time of day drives the sky, the lighting and the theme.
 */

const IST = 5.5 * 3600e3;
const KEY = "mb-clock-offset";
export const SUNRISE = 6;
export const SUNSET = 18.5;

type T = {
  offset: number; // ms added to real time
  theme: "light" | "dark";
  set: (p: Partial<T>) => void;
};

export const useTime = create<T>((set) => ({ offset: 0, theme: "dark", set: (p) => set(p) }));

/** Virtual now (ms since epoch). */
export const nowMs = () => Date.now() + useTime.getState().offset;

/** Hours since IST midnight, fractional (0–24). */
export function istHours(ms = nowMs()) {
  const d = new Date(ms + IST);
  return d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600 + d.getUTCMilliseconds() / 3.6e6;
}

export const isDay = (h: number) => h >= SUNRISE && h < SUNSET;

export function shiftClock(ms: number) {
  const s = useTime.getState();
  s.set({ offset: s.offset + ms });
}

let anim = 0;
/** Spin the clock forward to a given IST hour (a quick time-lapse). */
export function spinTo(targetHour: number, duration = 1600) {
  cancelAnimationFrame(anim);
  const h = istHours();
  const forward = (((targetHour - h) % 24) + 24) % 24;
  const from = useTime.getState().offset;
  const to = from + forward * 3600e3;
  const t0 = performance.now();
  const step = () => {
    const k = Math.min(1, (performance.now() - t0) / duration);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    useTime.getState().set({ offset: from + (to - from) * e });
    if (k < 1) anim = requestAnimationFrame(step);
  };
  anim = requestAnimationFrame(step);
}

/** Theme toggle: light → noon, dark → 9 pm. The clock spins to match. */
export function toggleTheme() {
  spinTo(useTime.getState().theme === "dark" ? 12 : 21);
}

/** Keeps the html theme attribute in sync with the clock (and remembers the offset for the visit). */
export function useTimeTheme() {
  useEffect(() => {
    const saved = Number(sessionStorage.getItem(KEY));
    if (saved) useTime.getState().set({ offset: saved });
    const apply = () => {
      const theme = isDay(istHours()) ? "light" : "dark";
      if (useTime.getState().theme !== theme) useTime.getState().set({ theme });
      document.documentElement.dataset.theme = theme;
    };
    apply();
    const id = setInterval(apply, 250);
    const unsub = useTime.subscribe((s, p) => {
      if (s.offset !== p.offset) {
        sessionStorage.setItem(KEY, String(s.offset));
        apply();
      }
    });
    return () => {
      clearInterval(id);
      unsub();
    };
  }, []);
}

/* ───────────── sky colours through the day ───────────── */

const KEYS: [number, string, string][] = [
  // hour, sky top, horizon
  [0, "#05080f", "#0c1424"],
  [5.2, "#0a1226", "#1d2440"],
  [6.0, "#27365e", "#e89a6a"],
  [7.0, "#4e8ccc", "#bfe0f3"],
  [12, "#3f86d6", "#d6ecff"],
  [17.4, "#4d86c8", "#f1d3a6"],
  [18.5, "#33396b", "#ef8458"],
  [19.3, "#111a34", "#352a4d"],
  [24, "#05080f", "#0c1424"],
];
const ca = new THREE.Color();
const cb = new THREE.Color();

export function skyColors(h: number, top: THREE.Color, horizon: THREE.Color) {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++;
  const [h0, t0, z0] = KEYS[i];
  const [h1, t1, z1] = KEYS[i + 1];
  const k = THREE.MathUtils.smoothstep(h, h0, h1);
  top.copy(ca.set(t0)).lerp(cb.set(t1), k);
  horizon.copy(ca.set(z0)).lerp(cb.set(z1), k);
}

/** 0 at night → 1 at midday (smooth through sunrise / sunset). */
export function daylight(h: number) {
  const rise = THREE.MathUtils.smoothstep(h, SUNRISE - 0.4, SUNRISE + 1.2);
  const set = 1 - THREE.MathUtils.smoothstep(h, SUNSET - 1.2, SUNSET + 0.4);
  return Math.min(rise, set);
}
