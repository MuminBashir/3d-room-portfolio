"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Edges, RoundedBox } from "@react-three/drei";
import { RoundedBoxGeometry } from "three-stdlib";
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
      {/* stand on the monitor shelf */}
      <RoundedBox args={[0.3, 0.012, 0.18]} radius={0.005} position={[0, deskY + 0.133, 0.0]} castShadow>
        <meshStandardMaterial color="#2a2e34" metalness={0.7} roughness={0.3} />
      </RoundedBox>
      <mesh position={[0, deskY + 0.27, -0.035]} castShadow>
        <boxGeometry args={[0.06, 0.27, 0.025]} />
        <meshStandardMaterial color="#2a2e34" metalness={0.7} roughness={0.3} />
      </mesh>
      <group position={[0, 1.36, 0.02]} rotation={[-0.04, 0, 0]}>
        <RoundedBox args={[1.2, 0.7, 0.04]} radius={0.012} castShadow>
          <meshStandardMaterial color="#16191e" metalness={0.5} roughness={0.35} />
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
        <pointLight position={[0, 0, 0.5]} color={C.mint} intensity={active ? 0.9 : hovered ? 0.8 : 0.45} distance={1.6} />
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

/**
 * A 75% gasket-mount mechanical keyboard (AULA F75 style): function row with a
 * volume knob, white case, white / ice-blue two-tone keycaps on a dark plate.
 * `key` is the KeyboardEvent.key it lights up for; `insert` types into the terminal.
 */
type KeyDef = { id: string; label: string; w: number; key?: string; insert?: string; gap?: number };

const ch = (c: string, label = c.toUpperCase()): KeyDef => ({ id: c, label, w: 1, key: c, insert: c });
const mod = (id: string, label: string, w = 1, key = id): KeyDef => ({ id, label, w, key });

const ROWS: KeyDef[][] = [
  [
    mod("Escape", "esc"),
    ...Array.from({ length: 12 }, (_, i) => ({ ...mod(`F${i + 1}`, `F${i + 1}`), gap: i % 4 === 0 ? 0.25 : 0 })),
    { ...mod("Delete", "del"), gap: 0.25 },
  ],
  [ch("`", "`"), ..."1234567890".split("").map((c) => ch(c, c)), ch("-", "-"), ch("=", "="), mod("Backspace", "⌫", 2), mod("Home", "home")],
  [mod("Tab", "tab", 1.5), ..."qwertyuiop".split("").map((c) => ch(c)), ch("[", "["), ch("]", "]"), ch("\\", "\\"), mod("PageUp", "pgup")].map((k, i) => (i === 13 ? { ...k, w: 1.5 } : k)),
  [mod("CapsLock", "caps", 1.75), ..."asdfghjkl".split("").map((c) => ch(c)), ch(";", ";"), ch("'", "'"), mod("Enter", "enter", 2.25), mod("PageDown", "pgdn")],
  [mod("Shift", "shift", 2.25), ..."zxcvbnm".split("").map((c) => ch(c)), ch(",", ","), ch(".", "."), ch("/", "/"), mod("ShiftR", "shift", 1.75, "Shift"), mod("ArrowUp", "↑"), mod("End", "end")],
  [
    mod("Control", "ctrl", 1.25),
    mod("Meta", "win", 1.25),
    mod("Alt", "alt", 1.25),
    { id: " ", label: "", w: 6.25, key: " ", insert: " " },
    mod("AltR", "alt", 1, "Alt"),
    mod("Fn", "fn"),
    mod("ControlR", "ctrl", 1, "Control"),
    mod("ArrowLeft", "←"),
    mod("ArrowDown", "↓"),
    mod("ArrowRight", "→"),
  ],
];

const U = 0.034; // key pitch (m)
const GAP = 0.004;
const CAP_H = 0.013;

/** Keycap colourway: white alphas, ice-blue modifiers, blue accents. */
const CAP = {
  alpha: { cap: "#f6f6f3", legend: "#26314d" },
  mod: { cap: "#c4d4ea", legend: "#2b3858" },
  accent: { cap: "#4f7fd1", legend: "#ffffff" },
} as const;
const ACCENT = new Set(["Escape", "Enter", " ", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"]);
const capKind = (k: KeyDef): keyof typeof CAP => (ACCENT.has(k.id) ? "accent" : k.insert ? "alpha" : "mod");

const ATLAS = { w: 1280, h: 640, cols: 10, rows: 10 };

export function Keyboard3D({ deskY }: { deskY: number }) {
  const active = useStore((s) => s.panel === "terminal");
  const [hover, setHover] = useState<string | null>(null);
  const keyRefs = useRef<Record<string, THREE.Group | null>>({});

  const flat = useMemo(() => ROWS.flat(), []);
  // legend atlas: one cell per key, painted in that key's cap colour
  const atlas = useCanvasTexture(
    ATLAS.w,
    ATLAS.h,
    (g, w, h) => {
      const cw = w / ATLAS.cols;
      const chh = h / ATLAS.rows;
      flat.forEach((k, i) => {
        const x = (i % ATLAS.cols) * cw;
        const y = Math.floor(i / ATLAS.cols) * chh;
        const kind = CAP[capKind(k)];
        g.fillStyle = kind.cap;
        g.fillRect(x, y, cw, chh);
        g.fillStyle = kind.legend;
        g.font = `600 ${k.label.length > 2 ? 17 : 29}px ${fontVar("body")}`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(k.label, x + cw / 2, y + chh / 2 + 1);
      });
    },
    [],
    undefined,
    true,
  );

  const { keys, width, depth } = useMemo(() => {
    const rowW = (row: KeyDef[]) => row.reduce((a, k) => a + (k.w + (k.gap ?? 0)) * U, 0) - GAP;
    const width = Math.max(...ROWS.map(rowW));
    const depth = ROWS.length * U - GAP + 0.006; // a little extra space under the function row
    const out: { k: KeyDef; x: number; z: number; w: number; geo: THREE.PlaneGeometry }[] = [];
    ROWS.forEach((row, ri) => {
      let x = -width / 2;
      const z = -depth / 2 + U / 2 + ri * U + (ri > 0 ? 0.006 : 0);
      for (const k of row) {
        x += (k.gap ?? 0) * U;
        const w = k.w * U - GAP;
        const i = flat.indexOf(k);
        const tw = w * 0.9;
        const th = (U - GAP) * 0.9;
        const geo = new THREE.PlaneGeometry(tw, th);
        const u0 = (i % ATLAS.cols) / ATLAS.cols;
        const v1 = 1 - Math.floor(i / ATLAS.cols) / ATLAS.rows;
        const cellAspect = ATLAS.w / ATLAS.cols / (ATLAS.h / ATLAS.rows);
        const uw = (1 / ATLAS.cols) * Math.min(1, tw / th / cellAspect);
        const uh = (1 / ATLAS.rows) * Math.min(1, cellAspect / (tw / th));
        const uc = u0 + 1 / ATLAS.cols / 2;
        const vc = v1 - 1 / ATLAS.rows / 2;
        const uv = geo.attributes.uv as THREE.BufferAttribute;
        for (let n = 0; n < uv.count; n++) uv.setXY(n, uv.getX(n) === 0 ? uc - uw / 2 : uc + uw / 2, uv.getY(n) === 0 ? vc - uh / 2 : vc + uh / 2);
        out.push({ k, x: x + w / 2, z, w, geo });
        x += w + GAP;
      }
    });
    return { keys: out, width, depth };
  }, [flat]);

  const capGeo = useMemo(() => {
    const m = new Map<number, RoundedBoxGeometry>();
    for (const { w } of keys) if (!m.has(w)) m.set(w, new RoundedBoxGeometry(w, CAP_H, U - GAP, 2, 0.003));
    return m;
  }, [keys]);
  const capMat = useMemo(
    () => ({
      alpha: new THREE.MeshStandardMaterial({ color: CAP.alpha.cap, roughness: 0.6 }),
      mod: new THREE.MeshStandardMaterial({ color: CAP.mod.cap, roughness: 0.6 }),
      accent: new THREE.MeshStandardMaterial({ color: CAP.accent.cap, roughness: 0.55 }),
    }),
    [],
  );

  useAnim((_, __, raw) => {
    const now = performance.now();
    for (const { k } of keys) {
      const g = keyRefs.current[k.id];
      if (!g) continue;
      const t = keyPresses.get(k.key ?? k.id) ?? (k.key && k.key.length === 1 ? keyPresses.get(k.key.toUpperCase()) : undefined);
      const down = t !== undefined && now - t < 130;
      const target = down ? -0.005 : hover === k.id && active ? 0.0015 : 0;
      g.position.y = THREE.MathUtils.lerp(g.position.y, target, damp(down ? 40 : 14, raw));
    }
  });

  const press = (k: KeyDef) => (e: ThreeEvent<MouseEvent>) => {
    if (!active) return; // first click opens the PC
    e.stopPropagation();
    pressKey(k.key ?? k.id);
    const t = useTerminal.getState();
    if (k.insert) t.insert(k.insert);
    else if (k.id === "Backspace" || k.id === "Delete") t.backspace();
    else if (k.id === "Enter") t.exec();
    else if (k.id === "Tab") t.tab();
    else if (k.id === "ArrowUp") t.historyUp();
    else if (k.id === "ArrowDown") t.historyDown();
    else if (k.id === "ArrowLeft") t.moveCaret(-1);
    else if (k.id === "ArrowRight") t.moveCaret(1);
    else if (k.id === "PageUp") t.scrollBy(10);
    else if (k.id === "PageDown") t.scrollBy(-10);
    else if (k.id === "Escape") openPanel(null);
    if (k.id !== "Escape") focusTerminalInput();
  };

  const CASE = { w: width + 0.026, d: depth + 0.024, h: 0.03 };
  return (
    <group position={[-1.25, deskY + 0.04, -3.12]} rotation={[0.07, 0, 0]}>
      {/* white case with a slightly raised rim, dark plate inside */}
      <RoundedBox args={[CASE.w, CASE.h, CASE.d]} radius={0.007} smoothness={3} position={[0, -0.002, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#eef0f2" roughness={0.45} />
      </RoundedBox>
      <mesh position={[0, CASE.h / 2 - 0.0015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width + 0.004, depth + 0.004]} />
        <meshStandardMaterial color="#2a2e35" roughness={0.7} />
      </mesh>
      {/* volume knob, top right */}
      <group position={[width / 2 - U * 0.5, CASE.h / 2 + 0.006, -depth / 2 + U / 2]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.013, 0.013, 0.014, 32]} />
          <meshStandardMaterial color="#c9ccd1" roughness={0.3} metalness={0.9} />
        </mesh>
        <mesh position={[0, 0.0072, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.011, 32]} />
          <meshStandardMaterial color="#dfe2e6" roughness={0.2} metalness={0.9} />
        </mesh>
      </group>
      {/* soft white underglow along the front edge */}
      <mesh position={[0, -0.015, CASE.d / 2 - 0.004]}>
        <boxGeometry args={[CASE.w - 0.03, 0.002, 0.004]} />
        <meshBasicMaterial color="#cfe1ff" toneMapped={false} />
      </mesh>
      {keys.map(({ k, x, z, w, geo }) => (
        <group key={k.id} position={[x, CASE.h / 2 + CAP_H / 2 - 0.001, z]}>
          <group ref={(g) => { keyRefs.current[k.id] = g; }}>
            <mesh
              geometry={capGeo.get(w)}
              material={capMat[capKind(k)]}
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
            <mesh geometry={geo} position={[0, CAP_H / 2 + 0.0009, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
              <meshStandardMaterial
                map={atlas}
                roughness={0.6}
                polygonOffset
                polygonOffsetFactor={-4}
                emissiveMap={atlas}
                emissive="#ffffff"
                emissiveIntensity={active ? (hover === k.id ? 0.3 : 0.06) : 0.02}
              />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}
