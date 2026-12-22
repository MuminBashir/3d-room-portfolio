"use client";
/**
 * Sound effects (Web Audio, pre-decoded) and background music (looped <audio>).
 * Files live in /public/sounds and /public/music — see public/sounds/CREDITS.txt.
 */

export type Sfx =
  | "key"
  | "keyEnter"
  | "folderOpen"
  | "folderClose"
  | "pageFlip"
  | "paper"
  | "rackOpen"
  | "rackClose"
  | "drawerOut"
  | "drawerIn"
  | "module"
  | "switch"
  | "notePick"
  | "notePlace"
  | "click"
  | "open"
  | "binFall"
  | "binUp"
  | "paperIn"
  | "curtainOpen"
  | "curtainClose";

const FILES: Record<Sfx, string[]> = {
  key: ["key1", "key2", "key3", "key4", "key5", "key6"],
  keyEnter: ["keyEnter"],
  folderOpen: ["folderOpen"],
  folderClose: ["folderClose"],
  pageFlip: ["pageFlip"],
  paper: ["paper"],
  rackOpen: ["rackOpen"],
  rackClose: ["rackClose"],
  drawerOut: ["drawerOut"],
  drawerIn: ["drawerIn"],
  module: ["module"],
  switch: ["module"],
  notePick: ["notePick"],
  notePlace: ["notePlace"],
  click: ["click"],
  open: ["open"],
  binFall: ["binFall"],
  binUp: ["binUp"],
  paperIn: ["paperIn"],
  curtainOpen: ["curtainOpen"],
  curtainClose: ["curtainClose"],
};

const VOLUME: Partial<Record<Sfx, number>> = {
  key: 0.35,
  keyEnter: 0.45,
  click: 0.3,
  open: 0.3,
  module: 0.35,
  drawerOut: 0.45,
  drawerIn: 0.4,
  binFall: 0.55,
  binUp: 0.6,
  paperIn: 0.6,
  curtainOpen: 0.5,
  curtainClose: 0.5,
};

const MUSIC_SRC = "/music/calm-piano.mp3";
const MUSIC_VOLUME = 0.12;
const MUTE_KEY = "mb-music-muted";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const buffers = new Map<string, AudioBuffer>();
let loading: Promise<void> | null = null;
let sfxEnabled = true;

function ensureContext() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function preload() {
  if (loading) return loading;
  const c = ensureContext();
  if (!c) return Promise.resolve();
  const names = [...new Set(Object.values(FILES).flat())];
  loading = Promise.all(
    names.map(async (n) => {
      try {
        const res = await fetch(`/sounds/${n}.mp3`);
        buffers.set(n, await c.decodeAudioData(await res.arrayBuffer()));
      } catch {
        /* a missing sound just stays silent */
      }
    }),
  ).then(() => undefined);
  return loading;
}

/** Play a sound effect. Small random pitch/volume variation keeps repeats natural. */
export function sfx(name: Sfx, opts: { volume?: number; rate?: number } = {}) {
  if (!sfxEnabled) return;
  const c = ensureContext();
  if (!c || !master) return;
  void preload();
  const files = FILES[name];
  const buf = buffers.get(files[Math.floor(Math.random() * files.length)]);
  if (!buf) return;
  const src = c.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = (opts.rate ?? 1) * (0.94 + Math.random() * 0.12);
  const g = c.createGain();
  g.gain.value = (opts.volume ?? VOLUME[name] ?? 0.55) * (0.9 + Math.random() * 0.2);
  src.connect(g).connect(master);
  src.start();
}

export function setSfxEnabled(on: boolean) {
  sfxEnabled = on;
}

/* ───────────── music ───────────── */

let music: HTMLAudioElement | null = null;
let wantMusic = false;

export function musicMuted() {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(MUTE_KEY) === "1";
}

function musicEl() {
  if (!music) {
    music = new Audio(MUSIC_SRC);
    music.loop = true;
    music.volume = MUSIC_VOLUME;
    music.preload = "auto";
  }
  return music;
}

function fade(el: HTMLAudioElement, to: number, ms: number, done?: () => void) {
  const from = el.volume;
  const t0 = performance.now();
  const step = () => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    el.volume = from + (to - from) * k;
    if (k < 1) requestAnimationFrame(step);
    else done?.();
  };
  requestAnimationFrame(step);
}

/** Start the room's music (needs a prior user gesture — call from one, or it retries on the next). */
export function startMusic() {
  wantMusic = true;
  if (musicMuted()) return;
  const el = musicEl();
  if (!el.paused) return;
  el.volume = 0;
  el.play().then(
    () => fade(el, MUSIC_VOLUME, 2500),
    () => {
      /* autoplay blocked — the first click / key press will start it */
    },
  );
}

export function stopMusic() {
  wantMusic = false;
  const el = music;
  if (el && !el.paused) fade(el, 0, 600, () => el.pause());
}

export function setMusicMuted(muted: boolean) {
  localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  if (muted) {
    const el = music;
    if (el && !el.paused) fade(el, 0, 400, () => el.pause());
  } else if (wantMusic) startMusic();
}

/** Unlock audio on the first user gesture (browsers block sound until then). */
export function unlockAudioOnGesture() {
  const unlock = () => {
    ensureContext();
    void preload();
    if (wantMusic) startMusic();
  };
  window.addEventListener("pointerdown", unlock, { capture: true });
  window.addEventListener("keydown", unlock, { capture: true });
  return () => {
    window.removeEventListener("pointerdown", unlock, { capture: true });
    window.removeEventListener("keydown", unlock, { capture: true });
  };
}
