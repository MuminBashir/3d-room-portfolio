"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Edges, RoundedBox } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { useStore } from "@/lib/store";
import { useTerminal, keyPresses, pressKey } from "@/lib/terminalStore";
import { copyEmail, openPanel, openResume } from "@/lib/actions";
import type { Line, Seg } from "../terminal/commandRegistry";
import { C, damp, setCursor, useAnim } from "../scenes/common";
import { fontVar, useCanvasTexture, type Draw } from "./textures";

const PROMPT = "mumin@portfolio:~$ ";
const SCREEN = { w: 1600, h: 900, pad: 34, top: 58, font: 27, lineH: 38 };
const COLORS: Record<string, string> = {
  accent: C.signal,
  muted: C.slate,
  warn: C.amber,
  blue: C.blue,
  mint: C.mint,
  bold: C.white,
  prompt: C.signal,
  plain: "rgba(242,244,240,0.86)",
};

type Chunk = { t: string; c: string; seg?: Exclude<Seg, string> };
type Hit = { x0: number; x1: number; y0: number; y1: number; seg: Exclude<Seg, string> };

/** Split terminal lines into screen rows of at most `cols` characters, keeping segment styling. */
function layout(lines: Line[], cols: number): Chunk[][] {
  const rows: Chunk[][] = [];
  for (const line of lines) {
    let row: Chunk[] = [];
    let used = 0;
    for (const seg of line) {
      const s = typeof seg === "string" ? { t: seg } : seg;
      const c = typeof seg === "string" ? "plain" : (seg.c ?? (seg.cmd || seg.href || seg.panel || seg.project || seg.action ? "accent" : "bold"));
      let text = s.t;
      while (text.length) {
        const room = cols - used;
        if (room <= 0) {
          rows.push(row);
          row = [];
          used = 0;
          continue;
        }
        const part = text.slice(0, room);
        row.push({ t: part, c, seg: typeof seg === "string" ? undefined : seg });
        used += part.length;
        text = text.slice(room);
      }
    }
    rows.push(row);
  }
  return rows;
}

/* ───────────────────────── Monitor ───────────────────────── */

export function Monitor({ deskY }: { deskY: number }) {
  const active = useStore((s) => s.panel === "terminal");
  const hovered = useStore((s) => s.hovered === "terminal");
  const blink = useRef(true);
  const tick = useRef(0);
  const hits = useRef<Hit[]>([]);
  const activeRef = useRef(active);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  const draw: Draw = (g, w, h) => {
    const t = useTerminal.getState();
    const on = activeRef.current;
    g.fillStyle = "#06100c";
    g.fillRect(0, 0, w, h);
    // title bar
    g.fillStyle = "#0f1c17";
    g.fillRect(0, 0, w, SCREEN.top - 12);
    ["#ff6b6b", C.amber, C.signal].forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(30 + i * 30, (SCREEN.top - 12) / 2, 9, 0, Math.PI * 2);
      g.fill();
    });
    g.font = `500 20px ${fontVar("mono")}`;
    g.textAlign = "center";
    g.fillStyle = C.slate;
    g.fillText(on ? "mumin@portfolio — type a command · esc to leave" : "mumin@portfolio — click to use this computer", w / 2, 30);
    g.textAlign = "left";

    g.font = `500 ${SCREEN.font}px ${fontVar("mono")}`;
    const cw = g.measureText("M").width;
    const cols = Math.floor((w - SCREEN.pad * 2) / cw);

    // build rows: history, then the input line (+ completion hints)
    const lines: Line[] = [];
    for (const e of t.entries) {
      if (e.cmd !== null) lines.push([{ t: PROMPT, c: "accent" }, { t: e.cmd, c: "bold" }]);
      lines.push(...e.lines);
      lines.push([""]);
    }
    const hist = layout(lines, cols);
    const inputRows = layout([[{ t: PROMPT, c: "accent" }, { t: t.value || " ", c: "bold" }]], cols);
    const hintRows = t.hint.length ? layout([[{ t: t.hint.join("   "), c: "muted" }]], cols) : [];
    const all = [...hist, ...inputRows, ...hintRows];

    const visible = Math.floor((h - SCREEN.top - SCREEN.pad) / SCREEN.lineH);
    const maxScroll = Math.max(0, all.length - visible);
    const scroll = Math.min(t.scroll, maxScroll);
    const start = Math.max(0, all.length - visible - scroll);
    const shown = all.slice(start, start + visible);

    hits.current = [];
    shown.forEach((row, r) => {
      const y = SCREEN.top + 8 + r * SCREEN.lineH;
      let x = SCREEN.pad;
      for (const ch of row) {
        g.fillStyle = COLORS[ch.c] ?? COLORS.plain;
        g.fillText(ch.t, x, y + SCREEN.font);
        const wpx = ch.t.length * cw;
        if (ch.seg && (ch.seg.cmd || ch.seg.href || ch.seg.panel || ch.seg.project || ch.seg.action)) {
          g.fillRect(x, y + SCREEN.font + 5, wpx, 1.5); // dotted-ish underline
          hits.current.push({ x0: x, x1: x + wpx, y0: y, y1: y + SCREEN.lineH, seg: ch.seg });
        }
        x += wpx;
      }
    });

    // cursor on the input line
    const inputStartIdx = hist.length - start;
    const caretPos = PROMPT.length + t.caret;
    const cr = Math.floor(caretPos / cols);
    const cc = caretPos % cols;
    const cy = SCREEN.top + 8 + (inputStartIdx + cr) * SCREEN.lineH;
    if (blink.current && cy >= SCREEN.top && cy < h - SCREEN.lineH) {
      g.fillStyle = on ? C.signal : "rgba(183,227,138,0.5)";
      g.fillRect(SCREEN.pad + cc * cw, cy + 4, cw, SCREEN.font + 4);
      const under = (t.value + " ")[t.caret];
      if (on && under && under !== " ") {
        g.fillStyle = "#06100c";
        g.fillText(under, SCREEN.pad + cc * cw, cy + SCREEN.font);
      }
    }

    // scrollbar
    if (maxScroll > 0) {
      const trackH = h - SCREEN.top - 20;
      const barH = Math.max(40, (visible / all.length) * trackH);
      const barY = SCREEN.top + (1 - (scroll + visible) / all.length) * trackH;
      g.fillStyle = "rgba(138,152,165,0.35)";
      g.fillRect(w - 12, barY, 5, barH);
    }

    // scanlines
    g.fillStyle = "rgba(110,231,183,0.022)";
    for (let s = 0; s < h; s += 4) g.fillRect(0, s, w, 1);
  };

  const tex = useCanvasTexture(SCREEN.w, SCREEN.h, draw);

  // redraw whenever the terminal state changes or focus toggles
  useEffect(() => useTerminal.subscribe(() => tex.redraw(draw)));
  useEffect(() => {
    blink.current = true;
    tex.redraw(draw);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
  useAnim((_, d, raw) => {
    tick.current += raw;
    if (tick.current > 0.5) {
      tick.current = 0;
      blink.current = d > 0 ? !blink.current : true;
      tex.redraw(draw);
    }
  });

  const onScreenClick = (e: ThreeEvent<MouseEvent>) => {
    if (!activeRef.current) return; // first click: let the PC open
    e.stopPropagation();
    focusTerminalInput();
    if (!e.uv) return;
    const x = e.uv.x * SCREEN.w;
    const y = (1 - e.uv.y) * SCREEN.h;
    const hit = hits.current.find((h) => x >= h.x0 && x <= h.x1 && y >= h.y0 && y <= h.y1);
    if (hit) runSeg(hit.seg);
  };

  const onScreenMove = (e: ThreeEvent<PointerEvent>) => {
    if (!activeRef.current || !e.uv) return;
    const x = e.uv.x * SCREEN.w;
    const y = (1 - e.uv.y) * SCREEN.h;
    setCursor(hits.current.some((h) => x >= h.x0 && x <= h.x1 && y >= h.y0 && y <= h.y1));
  };

  return (
    <group position={[-1.25, 0, -3.62]}>
      <RoundedBox args={[0.34, 0.02, 0.22]} radius={0.01} position={[0, deskY + 0.04, 0.02]} castShadow>
        <meshStandardMaterial color="#20272e" metalness={0.7} roughness={0.3} />
      </RoundedBox>
      <mesh position={[0, deskY + 0.26, -0.02]} castShadow>
        <boxGeometry args={[0.06, 0.42, 0.03]} />
        <meshStandardMaterial color="#20272e" metalness={0.7} roughness={0.3} />
      </mesh>
      <group position={[0, 1.36, 0.02]} rotation={[-0.04, 0, 0]}>
        <RoundedBox args={[1.2, 0.7, 0.045]} radius={0.02} castShadow>
          <meshStandardMaterial color="#121820" metalness={0.5} roughness={0.35} />
          {(hovered || active) && <Edges color={C.signal} />}
        </RoundedBox>
        <mesh
          position={[0, 0, 0.024]}
          onClick={onScreenClick}
          onPointerMove={onScreenMove}
          onWheel={(e) => {
            if (!activeRef.current) return;
            e.stopPropagation();
            useTerminal.getState().scrollBy(e.deltaY < 0 ? 2 : -2);
          }}
        >
          <planeGeometry args={[1.13, 0.636]} />
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
        <pointLight position={[0, 0, 0.5]} color={C.mint} intensity={active ? 2.2 : hovered ? 2 : 1.2} distance={2.2} />
      </group>
    </group>
  );
}

function runSeg(seg: Exclude<Seg, string>) {
  const t = useTerminal.getState();
  if (seg.cmd) t.exec(seg.cmd);
  else if (seg.href) window.open(seg.href, seg.href.startsWith("http") ? "_blank" : "_self", "noopener");
  else if (seg.panel) openPanel(seg.panel);
  else if (seg.project) {
    openPanel("projects");
    useStore.getState().set({ project: seg.project });
  } else if (seg.action === "resume") openResume();
  else if (seg.action === "copy-email") copyEmail();
}

export function focusTerminalInput() {
  document.getElementById("terminal-input")?.focus({ preventScroll: true });
}

/* ───────────────────────── Keyboard ───────────────────────── */

type KeyDef = { id: string; label: string; w: number; insert?: string };

const ROWS: KeyDef[][] = [
  [..."1234567890-".split("").map((c) => ({ id: c, label: c, w: 1, insert: c })), { id: "Backspace", label: "⌫", w: 1.6 }],
  [{ id: "Tab", label: "tab", w: 1.5 }, ..."qwertyuiop".split("").map((c) => ({ id: c, label: c, w: 1, insert: c })), { id: "/", label: "/", w: 1.1, insert: "/" }],
  [..."asdfghjkl".split("").map((c) => ({ id: c, label: c, w: 1, insert: c })), { id: "Enter", label: "enter", w: 2.6 }],
  [{ id: "ArrowUp", label: "↑", w: 1.2 }, ..."zxcvbnm".split("").map((c) => ({ id: c, label: c, w: 1, insert: c })), { id: ".", label: ".", w: 1, insert: "." }, { id: "ArrowDown", label: "↓", w: 1.2 }, { id: "Escape", label: "esc", w: 1.6 }],
  [{ id: " ", label: "", w: 7, insert: " " }],
];

const U = 0.04; // key unit size (m)
const GAP = 0.006;

export function Keyboard3D({ deskY }: { deskY: number }) {
  const active = useStore((s) => s.panel === "terminal");
  const [hover, setHover] = useState<string | null>(null);
  const keyRefs = useRef<Record<string, THREE.Group | null>>({});

  // legend atlas: one cell per key
  const flat = useMemo(() => ROWS.flat(), []);
  const atlas = useCanvasTexture(1024, 512, (g, w, h) => {
    const cols = 8;
    const cw = w / cols;
    const ch = h / 8;
    flat.forEach((k, i) => {
      const x = (i % cols) * cw;
      const y = Math.floor(i / cols) * ch;
      g.fillStyle = "#1f2830";
      g.fillRect(x, y, cw, ch);
      g.fillStyle = k.insert || k.id === " " ? "#dfe7ee" : C.signal;
      g.font = `600 ${k.label.length > 1 ? 26 : 34}px ${fontVar("mono")}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(k.label, x + cw / 2, y + ch / 2 + 2);
    });
  });

  const keys = useMemo(() => {
    const out: { k: KeyDef; x: number; z: number; w: number; geo: THREE.PlaneGeometry }[] = [];
    const total = Math.max(...ROWS.map((r) => r.reduce((a, k) => a + k.w * U + GAP, -GAP)));
    ROWS.forEach((row, ri) => {
      const rowW = row.reduce((a, k) => a + k.w * U + GAP, -GAP);
      let x = -total / 2 + (total - rowW) / 2;
      for (const k of row) {
        const w = k.w * U;
        const i = flat.indexOf(k);
        const geo = new THREE.PlaneGeometry(w * 0.92, U * 0.86);
        // map this key's top to its atlas cell (keep aspect so long keys aren't stretched)
        const cols = 8;
        const u0 = (i % cols) / cols;
        const v1 = 1 - Math.floor(i / cols) / 8;
        const cellAspect = (1024 / 8) / (512 / 8); // 2:1 cells
        const keyAspect = (w * 0.92) / (U * 0.86);
        const uw = (1 / cols) * Math.min(1, keyAspect / cellAspect);
        const uc = u0 + 1 / cols / 2;
        const uv = geo.attributes.uv as THREE.BufferAttribute;
        for (let n = 0; n < uv.count; n++) {
          uv.setXY(n, uv.getX(n) === 0 ? uc - uw / 2 : uc + uw / 2, uv.getY(n) === 0 ? v1 - 1 / 8 : v1);
        }
        out.push({ k, x: x + w / 2, z: (ri - 2) * (U + GAP), w, geo });
        x += w + GAP;
      }
    });
    return out;
  }, [flat]);

  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const keyMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1b232a", roughness: 0.5, metalness: 0.2 }), []);

  useAnim((_, __, raw) => {
    const now = performance.now();
    for (const { k } of keys) {
      const g = keyRefs.current[k.id];
      if (!g) continue;
      const t = keyPresses.get(k.id);
      const down = t !== undefined && now - t < 130;
      const target = down ? -0.006 : hover === k.id && active ? 0.002 : 0;
      g.position.y = THREE.MathUtils.lerp(g.position.y, target, damp(down ? 40 : 14, raw));
    }
  });

  const press = (k: KeyDef) => (e: ThreeEvent<MouseEvent>) => {
    if (!active) return; // first click opens the PC
    e.stopPropagation();
    pressKey(k.id);
    const t = useTerminal.getState();
    if (k.insert) t.insert(k.insert);
    else if (k.id === "Backspace") t.backspace();
    else if (k.id === "Enter") t.exec();
    else if (k.id === "Tab") t.tab();
    else if (k.id === "ArrowUp") t.historyUp();
    else if (k.id === "ArrowDown") t.historyDown();
    else if (k.id === "Escape") openPanel(null);
    if (k.id !== "Escape") focusTerminalInput();
  };

  return (
    <group position={[-1.25, deskY + 0.045, -3.12]} rotation={[0.06, 0, 0]}>
      <RoundedBox args={[0.6, 0.022, 0.27]} radius={0.008} castShadow>
        <meshStandardMaterial color="#10161b" roughness={0.5} metalness={0.4} />
      </RoundedBox>
      <mesh position={[0, -0.006, 0.136]}>
        <boxGeometry args={[0.58, 0.004, 0.004]} />
        <meshBasicMaterial color={C.mint} toneMapped={false} />
      </mesh>
      {keys.map(({ k, x, z, w, geo }) => (
        <group key={k.id} position={[x, 0, z]}>
          <group ref={(g) => { keyRefs.current[k.id] = g; }}>
            <mesh
              geometry={boxGeo}
              material={keyMat}
              scale={[w * 0.92, 0.014, U * 0.86]}
              position={[0, 0.018, 0]}
              onClick={press(k)}
              onPointerOver={(e) => {
                if (!active) return;
                e.stopPropagation();
                setHover(k.id);
                setCursor(true);
              }}
              onPointerOut={() => {
                setHover((h) => (h === k.id ? null : h));
                setCursor(false);
              }}
              castShadow
            />
            <mesh geometry={geo} position={[0, 0.0256, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
              <meshStandardMaterial
                map={atlas}
                emissiveMap={atlas}
                emissive="#ffffff"
                emissiveIntensity={active ? (hover === k.id ? 0.55 : 0.28) : 0.12}
                roughness={0.6}
              />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}
