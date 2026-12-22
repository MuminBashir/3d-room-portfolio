"use client";
import { useEffect, useMemo } from "react";
import * as THREE from "three";

/** Resolve a next/font CSS variable (e.g. --font-space-grotesk) to its real family name. */
export function fontVar(name: "display" | "body" | "mono" | "neon" | "sign") {
  const v = { display: "--font-space-grotesk", body: "--font-inter", mono: "--font-jetbrains", neon: "--font-neon", sign: "--font-sign" }[name];
  if (typeof document === "undefined") return "sans-serif";
  const fam = getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  return fam || (name === "mono" ? "monospace" : "sans-serif");
}

export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

/**
 * A CanvasTexture drawn by `draw`. Redrawn once web fonts are ready, and
 * whenever `deps` change. Call `redraw()` on the returned texture for animation.
 */
export function useCanvasTexture(w: number, h: number, draw: Draw, deps: unknown[] = [], repeat?: [number, number], crisp = false) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const t = new THREE.CanvasTexture(c) as THREE.CanvasTexture & { redraw: (d?: Draw) => void };
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (crisp) {
      // fine text: skip mipmaps so it stays sharp when small rather than averaging into the background
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
    }
    if (repeat) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat[0], repeat[1]);
    }
    t.redraw = (d = draw) => {
      const g = c.getContext("2d")!;
      g.clearRect(0, 0, w, h);
      d(g, w, h);
      t.needsUpdate = true;
    };
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h]);

  useEffect(() => {
    tex.redraw(draw);
    let alive = true;
    document.fonts?.ready.then(() => alive && tex.redraw(draw));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tex, ...deps]);

  return tex;
}

/** Word-wrap helper for canvas text. Returns the y after the last line. */
export function wrapText(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number) {
  const words = text.split(" ");
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > maxW && line) {
      g.fillText(line, x, y);
      line = w;
      y += lineH;
    } else line = test;
  }
  if (line) g.fillText(line, x, y);
  return y + lineH;
}

export function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

/* Cross-origin images for canvas textures (sources must send CORS headers). */
const imgCache = new Map<string, HTMLImageElement>();
const waiting = new Map<string, Set<() => void>>();

/** Returns the image if loaded; otherwise starts loading and calls `onLoad` once it arrives. */
export function getImage(src: string, onLoad: () => void): HTMLImageElement | null {
  const img = imgCache.get(src);
  if (img?.complete && img.naturalWidth) return img;
  if (!waiting.has(src)) {
    waiting.set(src, new Set());
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => {
      waiting.get(src)?.forEach((f) => f());
      waiting.delete(src);
    };
    el.src = src;
    imgCache.set(src, el);
  }
  waiting.get(src)?.add(onLoad);
  return null;
}

/** Draw an image covering a box (like CSS object-fit: cover). */
export function drawCover(g: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / s;
  const sh = h / s;
  g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}
