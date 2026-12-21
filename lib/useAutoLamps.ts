"use client";
import { useEffect } from "react";
import { useStore } from "./store";
import { daylight, istHours } from "./time";

/**
 * The desk and bedside lamps follow the room's clock: on at dusk, off at dawn
 * (including when you drag the clock or flip the theme). In between, each one
 * can still be toggled by hand — the next sunrise or sunset resets them.
 */
export function useAutoLamps() {
  useEffect(() => {
    let wasNight: boolean | null = null;
    const check = () => {
      const night = daylight(istHours()) < 0.5;
      if (night === wasNight) return;
      wasNight = night;
      useStore.getState().set({ deskLamp: night, bedLamp: night }); // the floor lamp stays manual
    };
    check();
    const id = window.setInterval(check, 400);
    return () => window.clearInterval(id);
  }, []);
}
