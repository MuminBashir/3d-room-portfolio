"use client";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Edges, RoundedBox } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { groupOf, skillGroups, techInfo, techUsage, type SkillGroup } from "@/lib/content";
import { useStore } from "@/lib/store";
import { blip, openPanel } from "@/lib/actions";
import { C, Glow, damp, setCursor, useAnim } from "../scenes/common";
import Interactive from "./Interactive";
import { fontVar, roundRect, useCanvasTexture, wrapText, type Draw } from "./textures";
import { useCanvasHits } from "./useCanvasHits";

/* Rack geometry (local to the rack; the rack sits at RACK.pos in the room). */
export const RACK = {
  pos: new THREE.Vector3(2.35, 0, -3.35),
  w: 0.8,
  h: 2.1,
  d: 0.85,
  inner: { bottom: 0.1, top: 2.0 },
  pull: 0.62, // how far an open drawer slides out (m)
};
const UNIT_H = (RACK.inner.top - RACK.inner.bottom) / skillGroups.length;
/** Centre height of drawer `i` (0 = top drawer). */
export const unitY = (i: number) => RACK.inner.top - UNIT_H * (i + 0.5);
/** Where the info display sits (room space) for a given drawer height. */
export const displayPos = (y: number) => new THREE.Vector3(RACK.pos.x - 0.78, Math.max(0.75, Math.min(1.75, y + 0.1)), RACK.pos.z + 0.62);

export const GROUP_COLORS = [C.blue, C.amber, C.signal, C.mint, "#ff8f7a", C.blue, C.amber, "#c9a7ff", C.slate];
export const RACK_NAMES: Record<string, string> = {
  cloud: "CLOUD",
  iac: "INFRA AS CODE",
  cicd: "CI/CD",
  containers: "CONTAINERS / K8S",
  sre: "SRE / OBSERVABILITY",
  data: "DATA INFRA",
  lang: "LANGUAGES",
  app: "APP DEVELOPMENT",
  db: "DATABASES / TOOLS",
};

const blink = new Map<string, number[]>(); // per-drawer LED states (module-level so it survives re-renders)

function selectUnit(id: string | null) {
  blip(id ? "open" : "click");
  useStore.getState().set({ rackUnit: id, skill: null });
}
function selectSkill(tech: string) {
  blip("click");
  const g = groupOf(tech);
  useStore.getState().set({ skill: tech, rackUnit: g?.id ?? null });
}

/* ───────────────────────── the rack ───────────────────────── */

export default function SkillsRack() {
  const active = useStore((s) => s.panel === "skills");
  const door = useRef<THREE.Group>(null);

  useAnim((_, __, raw) => {
    if (!door.current) return;
    const open = useStore.getState().panel === "skills";
    door.current.rotation.y = THREE.MathUtils.lerp(door.current.rotation.y, open ? -1.95 : 0, useStore.getState().reducedMotion ? 1 : damp(open ? 3 : 6, raw));
  });

  const { w, h, d } = RACK;
  const t = 0.03; // panel thickness

  return (
    <Interactive id="skills" position={[RACK.pos.x, 0, RACK.pos.z]} labelAt={[0, 2.45, 0.2]} lift={0.02}>
      {/* hollow cabinet: sides, top, bottom, back */}
      <group>
        {[-1, 1].map((sx) => (
          <mesh key={sx} position={[sx * (w / 2 - t / 2), h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[t, h, d]} />
            <meshStandardMaterial color="#12181e" metalness={0.6} roughness={0.35} />
          </mesh>
        ))}
        <mesh position={[0, h - t / 2, 0]} castShadow>
          <boxGeometry args={[w, t, d]} />
          <meshStandardMaterial color="#12181e" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, t / 2 + 0.04, 0]}>
          <boxGeometry args={[w, t, d]} />
          <meshStandardMaterial color="#12181e" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, h / 2, -d / 2 + t / 2]}>
          <boxGeometry args={[w, h, t]} />
          <meshStandardMaterial color="#0c1116" metalness={0.4} roughness={0.6} />
        </mesh>
        {/* vertical rails with mounting holes glow */}
        {[-1, 1].map((sx) => (
          <mesh key={sx} position={[sx * (w / 2 - 0.05), h / 2, d / 2 - 0.03]}>
            <boxGeometry args={[0.02, RACK.inner.top - RACK.inner.bottom + 0.06, 0.02]} />
            <meshStandardMaterial color="#2b343c" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
        {/* feet */}
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * (w / 2 - 0.06), 0.02, sz * (d / 2 - 0.06)]}>
            <cylinderGeometry args={[0.025, 0.03, 0.04, 12]} />
            <meshStandardMaterial color="#0a0e12" />
          </mesh>
        )))}
      </group>

      {skillGroups.map((g, i) => (
        <Drawer key={g.id} group={g} index={i} />
      ))}

      {/* smoked-glass door, hinged on the left */}
      <group ref={door} position={[-w / 2, h / 2, d / 2 + 0.02]}>
        <mesh position={[w / 2, 0, 0]}>
          <boxGeometry args={[w, h - 0.02, 0.012]} />
          <meshStandardMaterial color="#9fd0ff" transparent opacity={0.1} roughness={0.05} metalness={0.9} depthWrite={false} />
        </mesh>
        <mesh position={[w / 2, 0, 0.008]}>
          <boxGeometry args={[w, h - 0.02, 0.001]} />
          <meshBasicMaterial transparent opacity={0} />
          <Edges color="#2f4150" />
        </mesh>
        {/* handle */}
        <mesh position={[w - 0.06, 0, 0.03]}>
          <boxGeometry args={[0.018, 0.5, 0.025]} />
          <meshStandardMaterial color="#3a444d" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      <Glow color={C.mint} scale={1.6} opacity={active ? 0.08 : 0.16} position={[0, 1.1, 0.6]} />
      <InfoDisplay />
    </Interactive>
  );
}

/* ───────────────────────── a drawer (rack unit) ───────────────────────── */

function Drawer({ group, index }: { group: SkillGroup; index: number }) {
  const sled = useRef<THREE.Group>(null);
  const isOpen = useStore((s) => s.panel === "skills" && s.rackUnit === group.id);
  const color = GROUP_COLORS[index];
  const y = unitY(index);
  const faceH = UNIT_H - 0.012;
  const tick = useRef(index * 0.07); // stagger LED updates between drawers
  const hover = useRef(false);

  if (!blink.has(group.id)) blink.set(group.id, Array.from({ length: 6 }, (_, k) => (k + index) % 3));

  const drawFace: Draw = (g, w, h) => {
    const leds = blink.get(group.id)!;
    g.fillStyle = "#161e25";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#0d1318";
    g.fillRect(0, h - 6, w, 6);
    // ears with screws
    g.fillStyle = "#222c35";
    g.fillRect(0, 0, 34, h);
    g.fillRect(w - 34, 0, 34, h);
    g.fillStyle = "#3a4651";
    [h * 0.3, h * 0.7].forEach((sy) => {
      g.beginPath();
      g.arc(17, sy, 6, 0, Math.PI * 2);
      g.arc(w - 17, sy, 6, 0, Math.PI * 2);
      g.fill();
    });
    // colour strip
    g.fillStyle = color;
    g.fillRect(46, 14, 8, h - 28);
    g.fillStyle = "#f2f4f0";
    g.font = `600 ${h * 0.27}px ${fontVar("mono")}`;
    g.fillText(RACK_NAMES[group.id], 70, h * 0.6);
    // LEDs
    leds.forEach((s, k) => {
      g.fillStyle = s === 0 ? "#1d2a24" : s === 1 ? C.mint : k === 5 ? C.amber : C.signal;
      g.beginPath();
      g.arc(w - 190 + k * 24, h / 2, 7, 0, Math.PI * 2);
      g.fill();
    });
    // handle
    g.fillStyle = "#3a4651";
    roundRect(g, w - 60, h * 0.25, 10, h * 0.5, 5);
    g.fill();
  };
  const face = useCanvasTexture(720, 150, drawFace);

  useAnim((_, d, raw) => {
    const s = useStore.getState();
    const open = s.panel === "skills" && s.rackUnit === group.id;
    const peek = !open && hover.current && s.panel === "skills" ? 0.04 : 0;
    if (sled.current) sled.current.position.z = THREE.MathUtils.lerp(sled.current.position.z, open ? RACK.pull : peek, s.reducedMotion ? 1 : damp(open ? 5 : 8, raw));
    tick.current += raw;
    if (d > 0 && tick.current > 0.6) {
      tick.current = Math.random() * 0.2;
      const a = blink.get(group.id)!;
      const k = Math.floor(Math.random() * a.length);
      a[k] = (a[k] + 1) % 3;
      face.redraw(drawFace);
    }
  });

  const onFace = (e: ThreeEvent<MouseEvent>) => {
    if (useStore.getState().panel !== "skills") return; // first click opens the rack
    e.stopPropagation();
    selectUnit(isOpen ? null : group.id);
  };

  const trayD = RACK.d - 0.12;
  const frontZ = RACK.d / 2 - 0.035;

  return (
    <group position={[0, y, 0]}>
      <group ref={sled}>
        {/* faceplate */}
        <mesh
          position={[0, 0, frontZ]}
          onClick={onFace}
          onPointerOver={(e) => {
            if (useStore.getState().panel !== "skills") return;
            e.stopPropagation();
            hover.current = true;
            setCursor(true);
          }}
          onPointerOut={() => {
            hover.current = false;
            setCursor(false);
          }}
        >
          <boxGeometry args={[RACK.w - 0.06, faceH, 0.02]} />
          <meshStandardMaterial color="#161e25" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, frontZ + 0.0105]} raycast={() => null}>
          <planeGeometry args={[RACK.w - 0.06, faceH]} />
          <meshBasicMaterial map={face} toneMapped={false} />
        </mesh>
        {/* tray behind the faceplate */}
        <mesh position={[0, -faceH / 2 + 0.012, frontZ - trayD / 2]} receiveShadow>
          <boxGeometry args={[RACK.w - 0.12, 0.012, trayD]} />
          <meshStandardMaterial color="#1a222a" metalness={0.6} roughness={0.4} />
        </mesh>
        {[-1, 1].map((sx) => (
          <mesh key={sx} position={[sx * (RACK.w / 2 - 0.065), -faceH / 2 + 0.035, frontZ - trayD / 2]}>
            <boxGeometry args={[0.008, 0.045, trayD]} />
            <meshStandardMaterial color="#2b343c" metalness={0.8} />
          </mesh>
        ))}
        {/* the skill modules */}
        <Modules group={group} color={color} baseY={-faceH / 2 + 0.018} backZ={frontZ - RACK.pull + 0.04} visible={isOpen} />
        {isOpen && <pointLight position={[0, 0.35, frontZ - 0.2]} intensity={1.1} distance={1.1} color="#e8fff4" />}
      </group>
    </group>
  );
}

/* skill modules laid in the tray: two columns of chips */
function Modules({ group, color, baseY, backZ, visible }: { group: SkillGroup; color: string; baseY: number; backZ: number; visible: boolean }) {
  const skill = useStore((s) => s.skill);
  const refs = useRef<(THREE.Group | null)[]>([]);
  const hover = useRef<string | null>(null);
  const chip = { w: 0.29, d: 0.125, h: 0.022 };

  useAnim((_, __, raw) => {
    const s = useStore.getState();
    group.items.forEach((t, k) => {
      const g = refs.current[k];
      if (!g) return;
      const on = s.skill === t;
      const target = on ? 0.05 : hover.current === t ? 0.02 : 0;
      g.position.y = THREE.MathUtils.lerp(g.position.y, baseY + chip.h / 2 + target, damp(10, raw));
    });
  });

  return (
    <group visible={visible}>
      {group.items.map((t, k) => {
        const col = k % 2;
        const row = Math.floor(k / 2);
        const x = (col ? 1 : -1) * (chip.w / 2 + 0.012);
        const z = backZ + row * (chip.d + 0.022) + chip.d / 2;
        return (
          <group key={t} ref={(g) => { refs.current[k] = g; }} position={[x, baseY + chip.h / 2, z]}>
            <Module tech={t} color={color} size={chip} selected={skill === t} onHover={(on) => (hover.current = on ? t : hover.current === t ? null : hover.current)} />
          </group>
        );
      })}
    </group>
  );
}

function Module({ tech, color, size, selected, onHover }: { tech: string; color: string; size: { w: number; d: number; h: number }; selected: boolean; onHover: (on: boolean) => void }) {
  const tex = useCanvasTexture(512, 220, (g, w, h) => {
    // PCB look
    g.fillStyle = "#123326";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(183,227,138,0.18)";
    g.lineWidth = 3;
    for (let k = 0; k < 6; k++) {
      g.beginPath();
      g.moveTo(0, 30 + k * 32);
      g.lineTo(60 + k * 10, 30 + k * 32);
      g.lineTo(90 + k * 10, 50 + k * 32);
      g.stroke();
    }
    // gold contacts
    g.fillStyle = "#c8a24a";
    for (let x = 20; x < w - 20; x += 22) g.fillRect(x, h - 22, 12, 22);
    // chip label
    g.fillStyle = "#0b1118";
    roundRect(g, 110, 26, w - 140, h - 70, 10);
    g.fill();
    g.fillStyle = color;
    g.fillRect(110, 26, 10, h - 70);
    g.fillStyle = "#f2f4f0";
    const box = { x: 136, y: 26, w: w - 140 - 46, h: h - 70 };
    const fit = (size: number) => {
      g.font = `600 ${size}px ${fontVar("mono")}`;
      if (g.measureText(tech).width <= box.w) return [tech];
      // two lines, breaking at the space that best balances them
      const words = tech.split(" ");
      if (words.length < 2) return null;
      let best: string[] | null = null;
      for (let k = 1; k < words.length; k++) {
        const a = words.slice(0, k).join(" ");
        const b = words.slice(k).join(" ");
        if (g.measureText(a).width <= box.w && g.measureText(b).width <= box.w) {
          if (!best || Math.abs(a.length - b.length) < Math.abs(best[0].length - best[1].length)) best = [a, b];
        }
      }
      return best && size * 2.3 <= box.h ? best : null;
    };
    let size = 44;
    let lines = fit(size);
    while (!lines && size > 18) lines = fit((size -= 2));
    lines ??= [tech];
    const lh = size * 1.15;
    const top = box.y + box.h / 2 - (lines.length * lh) / 2 + size * 0.85;
    lines.forEach((l, k) => g.fillText(l, box.x, top + k * lh));
  });
  return (
    <group
      onClick={(e) => {
        if (useStore.getState().panel !== "skills") return;
        e.stopPropagation();
        selectSkill(tech);
      }}
      onPointerOver={(e) => {
        if (useStore.getState().panel !== "skills") return;
        e.stopPropagation();
        onHover(true);
        setCursor(true);
      }}
      onPointerOut={() => {
        onHover(false);
        setCursor(false);
      }}
    >
      <RoundedBox args={[size.w, size.h, size.d]} radius={0.004} castShadow>
        <meshStandardMaterial color="#123326" roughness={0.5} metalness={0.3} emissive={color} emissiveIntensity={selected ? 0.35 : 0} />
      </RoundedBox>
      <mesh position={[0, size.h / 2 + 0.0008, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <planeGeometry args={[size.w - 0.004, size.d - 0.004]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {selected && <Glow color={color} scale={0.45} opacity={0.5} position={[0, 0.03, 0]} />}
    </group>
  );
}

/* ───────────────────────── arm-mounted info display ───────────────────────── */

const DISP = { w: 1100, h: 700 };

function InfoDisplay() {
  const unit = useStore((s) => s.rackUnit);
  const skill = useStore((s) => s.skill);
  const arm = useRef<THREE.Group>(null);
  const screen = useRef<THREE.Group>(null);
  const { handlers, clearHits, addHit } = useCanvasHits(DISP.w, DISP.h, () => useStore.getState().panel === "skills");

  const draw: Draw = (g, w, h) => {
    clearHits();
    const s = useStore.getState();
    const gi = skillGroups.findIndex((x) => x.id === s.rackUnit);
    const grp = skillGroups[gi];
    g.fillStyle = "#0a1014";
    g.fillRect(0, 0, w, h);
    const x = 40;
    let y = 120;

    if (!grp) {
      g.fillStyle = C.white;
      g.font = `700 56px ${fontVar("display")}`;
      g.fillText("Skills", x, y + 20);
      y += 120;
      g.font = `600 26px ${fontVar("mono")}`;
      skillGroups.forEach((sg, k) => {
        const cx = x + (k % 3) * 340;
        const cy = y + Math.floor(k / 3) * 64;
        g.fillStyle = GROUP_COLORS[k];
        g.fillRect(cx, cy - 22, 8, 30);
        g.fillStyle = "#dfe7ee";
        g.fillText(RACK_NAMES[sg.id], cx + 20, cy);
        addHit({ x0: cx - 8, y0: cy - 36, x1: cx + 320, y1: cy + 20, run: () => selectUnit(sg.id) });
      });
      return;
    }

    const color = GROUP_COLORS[gi];
    g.fillStyle = color;
    g.font = `600 26px ${fontVar("mono")}`;
    g.fillText(grp.label.toUpperCase(), x, y - 10);

    if (s.skill && grp.items.includes(s.skill)) {
      const tech = s.skill;
      g.fillStyle = C.white;
      g.font = `700 64px ${fontVar("display")}`;
      g.fillText(tech, x, y + 60);
      g.fillStyle = "rgba(242,244,240,0.75)";
      g.font = `400 30px ${fontVar("body")}`;
      y = wrapText(g, techInfo[tech] ?? "", x, y + 112, w - 80, 40) + 18;
      g.fillStyle = C.slate;
      g.font = `600 22px ${fontVar("mono")}`;
      g.fillText("USED IN", x, y);
      y += 22;
      const { roles, projs } = techUsage(tech);
      const rows = [
        ...roles.map((r) => ({ t: `${r.role} — ${r.company}`, k: "role", run: () => { openPanel("experience"); useStore.getState().set({ station: r.id }); } })),
        ...projs.map((p) => ({ t: `Project ${p.index} · ${p.title}`, k: "project", run: () => { openPanel("projects"); useStore.getState().set({ project: p.id }); } })),
      ];
      if (!rows.length) {
        g.fillStyle = "rgba(242,244,240,0.6)";
        g.font = `400 28px ${fontVar("body")}`;
        g.fillText("Resume skills list", x, y + 40);
      }
      g.font = `500 28px ${fontVar("body")}`;
      rows.slice(0, 5).forEach((r) => {
        g.fillStyle = "#14202a";
        roundRect(g, x, y + 10, w - 80, 58, 12);
        g.fill();
        g.fillStyle = r.k === "role" ? C.blue : C.amber;
        g.fillText(r.k === "role" ? "▣" : "▤", x + 18, y + 50);
        g.fillStyle = C.white;
        let label = r.t;
        while (g.measureText(label).width > w - 220 && label.length > 4) label = label.slice(0, -2);
        g.fillText(label === r.t ? r.t : `${label}…`, x + 60, y + 50);
        g.fillStyle = C.signal;
        g.textAlign = "right";
        g.fillText("→", w - x - 18, y + 50);
        g.textAlign = "left";
        addHit({ x0: x, y0: y + 10, x1: w - x, y1: y + 68, run: r.run });
        y += 70;
      });
    } else {
      y += 30;
      g.font = `600 30px ${fontVar("mono")}`;
      let cx = x;
      grp.items.forEach((t) => {
        const tw = g.measureText(t).width + 40;
        if (cx + tw > w - x) {
          cx = x;
          y += 70;
        }
        g.fillStyle = "#14202a";
        roundRect(g, cx, y, tw, 54, 27);
        g.fill();
        g.fillStyle = color;
        g.fillText(t, cx + 20, y + 37);
        addHit({ x0: cx, y0: y, x1: cx + tw, y1: y + 54, run: () => selectSkill(t) });
        cx += tw + 14;
      });
    }
  };

  const tex = useCanvasTexture(DISP.w, DISP.h, draw, [unit, skill]);
  useEffect(() => tex.redraw(draw));

  // the arm follows the open drawer's height
  const base = useMemo(() => new THREE.Vector3(), []);
  useAnim((_, __, raw) => {
    const s = useStore.getState();
    const gi = skillGroups.findIndex((x) => x.id === s.rackUnit);
    const y = gi >= 0 ? unitY(gi) : 1.3;
    const p = displayPos(y).sub(RACK.pos); // local to the rack
    if (arm.current) arm.current.position.lerp(base.set(p.x, 0, p.z), 1);
    if (screen.current) {
      screen.current.position.y = THREE.MathUtils.lerp(screen.current.position.y, p.y, s.reducedMotion ? 1 : damp(4, raw));
    }
  });

  return (
    <group ref={arm}>
      {/* floor stand */}
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.16, 0.18, 0.03, 24]} />
        <meshStandardMaterial color="#1b2127" metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 1.9, 10]} />
        <meshStandardMaterial color="#3a444d" metalness={0.85} roughness={0.25} />
      </mesh>
      <group ref={screen} position={[0, 1.3, 0.07]} rotation={[-0.42, -0.22, 0]}>
        {/* clamp */}
        <mesh position={[0, 0, -0.045]}>
          <boxGeometry args={[0.07, 0.06, 0.07]} />
          <meshStandardMaterial color="#2b343c" metalness={0.8} />
        </mesh>
        <RoundedBox args={[0.6, 0.39, 0.025]} radius={0.012}>
          <meshStandardMaterial color="#0d1318" metalness={0.5} roughness={0.35} />
        </RoundedBox>
        <mesh position={[0, 0, 0.0135]} {...handlers}>
          <planeGeometry args={[0.57, 0.362]} />
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
        <pointLight position={[0, 0, 0.3]} intensity={0.6} distance={0.9} color={C.mint} />
      </group>
    </group>
  );
}
