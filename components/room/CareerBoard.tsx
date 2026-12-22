"use client";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Edges, RoundedBox } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { experience, type Experience } from "@/lib/content";
import { useStore } from "@/lib/store";
import { sfx } from "@/lib/audio";
import { C, damp, rng, setCursor, useAnim } from "../scenes/common";
import Interactive from "./Interactive";
import { fontVar, useCanvasTexture, wrapText, type Draw } from "./textures";

/** Board centre in the room; notes are positioned in the board's local space (metres). */
export const BOARD = { pos: [0.85, 2.05, -4 + 0.04] as [number, number, number], w: 2.14, h: 1.3, surface: 0.028 };
const NOTE = { w: 0.5, h: 0.56 };
const PIN_DY = NOTE.h / 2 - 0.02; // pin sits at the top edge of the note
const NOTE_COLORS = [C.blue, C.amber, C.signal];

/** Note positions (centre, board-local). Kept for the visit so notes stay where you put them. */
const CHRONO = [...experience].reverse(); // CyberSpark → De Nada → Aqfer
const positions = new Map<string, { x: number; y: number }>(
  CHRONO.map((e, i) => [e.id, { x: -0.62 + i * 0.62, y: -0.06 + (i === 1 ? -0.06 : 0) }]),
);
const TILT = [-0.035, 0.02, 0.03];

const clampPos = (x: number, y: number) => ({
  x: THREE.MathUtils.clamp(x, -BOARD.w / 2 + NOTE.w / 2 + 0.02, BOARD.w / 2 - NOTE.w / 2 - 0.02),
  y: THREE.MathUtils.clamp(y, -BOARD.h / 2 + NOTE.h / 2 + 0.02, BOARD.h / 2 - NOTE.h / 2 - 0.02),
});

export default function CareerBoard() {
  const hovered = useStore((s) => s.hovered === "experience");
  const board = useRef<THREE.Group>(null);

  const drawCork: Draw = (g, w, h) => {
    g.fillStyle = "#6b5339";
    g.fillRect(0, 0, w, h);
    const r = rng(5);
    for (let i = 0; i < 6000; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(0,0,0,0.12)" : "rgba(255,230,190,0.08)";
      g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3);
    }
    g.fillStyle = "rgba(242,244,240,0.92)";
    g.font = `600 44px ${fontVar("display")}`;
    g.fillText("Career", 50, 76);
    // 13 · 6 · 24 in Roman numerals, bottom right, in inscription capitals
    g.font = `600 30px ${fontVar("sign")}`;
    (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "3px";
    g.textAlign = "right";
    g.fillStyle = "rgba(242,236,222,0.72)";
    g.fillText("XIII·VI·XXIV", w - 46, h - 38);
    (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
    g.textAlign = "left";
  };
  const cork = useCanvasTexture(1400, 850, drawCork);
  // the inscription face is only used on canvases, so load it explicitly, then repaint
  useEffect(() => {
    document.fonts?.load(`600 30px ${fontVar("sign")}`).then(() => cork.redraw(drawCork));
  }, [cork]);

  // put a picked-up note back when the bare cork is clicked
  const onCork = (e: ThreeEvent<MouseEvent>) => {
    const s = useStore.getState();
    if (s.panel !== "experience") return;
    e.stopPropagation();
    if (s.station) s.set({ station: null });
  };

  return (
    <Interactive id="experience" position={BOARD.pos} labelAt={[0, 0.95, 0.1]} lift={0.02}>
      <group ref={board}>
        <RoundedBox args={[BOARD.w + 0.1, BOARD.h + 0.1, 0.05]} radius={0.015} castShadow>
          <meshStandardMaterial color="#8f5f3c" roughness={0.6} />
          {hovered && <Edges color={C.signal} />}
        </RoundedBox>
        <mesh position={[0, 0, 0.026]} onClick={onCork}>
          <planeGeometry args={[BOARD.w, BOARD.h]} />
          <meshStandardMaterial map={cork} roughness={0.95} />
        </mesh>
        <Thread board={board} />
        {CHRONO.map((e, i) => (
          <Note key={e.id} e={e} i={i} board={board} />
        ))}
      </group>
    </Interactive>
  );
}

/* red string from pin to pin, sagging a little, following the notes as they move */
function Thread({ board }: { board: React.RefObject<THREE.Group | null> }) {
  const SEG = 12;
  const line = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array((CHRONO.length - 1) * (SEG + 1) * 3), 3));
    return new THREE.Line(geo, new THREE.LineBasicMaterial({ color: "#c0392b" }));
  }, []);
  const ref = useRef<THREE.Line>(null);
  useAnim(() => {
    const l = ref.current;
    if (!l || !board.current) return;
    const a = l.geometry.attributes.position as THREE.BufferAttribute;
    let k = 0;
    for (let i = 0; i < CHRONO.length - 1; i++) {
      const p0 = positions.get(CHRONO[i].id)!;
      const p1 = positions.get(CHRONO[i + 1].id)!;
      for (let s = 0; s <= SEG; s++) {
        const t = s / SEG;
        const x = p0.x + (p1.x - p0.x) * t;
        const y = p0.y + PIN_DY + (p1.y - p0.y) * t - Math.sin(t * Math.PI) * 0.05;
        a.setXYZ(k++, x, y, BOARD.surface + 0.012);
      }
    }
    a.needsUpdate = true;
  });
  return <primitive ref={ref} object={line} raycast={() => null} />;
}

function Note({ e, i, board }: { e: Experience; i: number; board: React.RefObject<THREE.Group | null> }) {
  const note = useRef<THREE.Group>(null);
  const pin = useRef<THREE.Group>(null);
  const hover = useRef(false);
  const pinHover = useRef(false);
  const drag = useRef<{ active: boolean; moved: number }>({ active: false, moved: 0 });
  const plane = useMemo(() => new THREE.Plane(), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const tmpQ = useMemo(() => new THREE.Quaternion(), []);
  const tmpN = useMemo(() => new THREE.Vector3(), []);

  const tex = useCanvasTexture(900, 1008, (g, w, h) => {
    g.fillStyle = "#f6f3e9";
    g.fillRect(0, 0, w, h);
    g.fillStyle = NOTE_COLORS[i];
    g.fillRect(0, 0, w, 16);
    const x = 56;
    g.fillStyle = "#5b6873";
    g.font = `600 32px ${fontVar("mono")}`;
    g.fillText(e.dates.toUpperCase(), x, 112);
    g.fillStyle = "#0b1118";
    g.font = `700 66px ${fontVar("display")}`;
    g.fillText(e.company, x, 192);
    g.fillStyle = "#26313a";
    g.font = `500 42px ${fontVar("display")}`;
    g.fillText(e.role, x, 250);
    g.fillStyle = "#6b7884";
    g.font = `400 30px ${fontVar("body")}`;
    g.fillText(e.location, x, 296);
    g.fillStyle = "#26313a";
    g.font = `400 33px ${fontVar("body")}`;
    let y = 372;
    for (const pt of e.points) y = wrapText(g, `•  ${pt}`, x, y, w - x * 2, 42) + 10;
    g.fillStyle = "#2c6e4e";
    g.font = `600 27px ${fontVar("mono")}`;
    wrapText(g, e.tech.join(" · "), x, Math.max(y + 20, h - 110), w - x * 2, 36);
  });

  useAnim((_s, _d, raw) => {
    const s = useStore.getState();
    const p = positions.get(e.id)!;
    const picked = s.panel === "experience" && s.station === e.id;
    const k = s.reducedMotion ? 1 : damp(picked ? 6 : 9, raw);
    const n = note.current;
    if (n) {
      const tx = picked ? 0 : p.x;
      const ty = picked ? -0.02 : p.y;
      const tz = picked ? 0.62 : BOARD.surface + 0.004 + i * 0.002 + (hover.current && s.panel === "experience" ? 0.012 : 0);
      n.position.x = THREE.MathUtils.lerp(n.position.x, tx, k);
      n.position.y = THREE.MathUtils.lerp(n.position.y, ty, k);
      n.position.z = THREE.MathUtils.lerp(n.position.z, tz, k);
      n.rotation.z = THREE.MathUtils.lerp(n.rotation.z, picked ? 0 : TILT[i], k);
      n.rotation.x = THREE.MathUtils.lerp(n.rotation.x, picked ? -0.06 : 0, k);
      n.scale.setScalar(THREE.MathUtils.lerp(n.scale.x, picked ? 1.55 : 1, k));
    }
    if (pin.current) {
      pin.current.position.set(p.x, p.y + PIN_DY, BOARD.surface + 0.02);
      const ps = drag.current.active ? 1.35 : pinHover.current && s.panel === "experience" ? 1.2 : 1;
      pin.current.scale.setScalar(THREE.MathUtils.lerp(pin.current.scale.x, ps, damp(14, raw)));
    }
  });

  /* ── pin: drag the note around the board ── */
  const onPinDown = (ev: ThreeEvent<PointerEvent>) => {
    const s = useStore.getState();
    if (s.panel !== "experience" || !board.current) return;
    ev.stopPropagation();
    if (s.station === e.id) s.set({ station: null });
    (ev.target as unknown as Element).setPointerCapture(ev.pointerId);
    // the board's surface plane in world space
    board.current.getWorldQuaternion(tmpQ);
    tmpN.set(0, 0, 1).applyQuaternion(tmpQ);
    const origin = board.current.localToWorld(new THREE.Vector3(0, 0, BOARD.surface + 0.02));
    plane.setFromNormalAndCoplanarPoint(tmpN, origin);
    drag.current = { active: true, moved: 0 };
    document.body.style.cursor = "grabbing";
  };
  const onPinMove = (ev: ThreeEvent<PointerEvent>) => {
    if (!drag.current.active || !board.current) return;
    ev.stopPropagation();
    if (!ev.ray.intersectPlane(plane, hit)) return;
    board.current.worldToLocal(hit);
    const prev = positions.get(e.id)!;
    const next = clampPos(hit.x, hit.y - PIN_DY);
    drag.current.moved += Math.hypot(next.x - prev.x, next.y - prev.y);
    positions.set(e.id, next);
  };
  const onPinUp = (ev: ThreeEvent<PointerEvent>) => {
    if (!drag.current.active) return;
    ev.stopPropagation();
    (ev.target as unknown as Element).releasePointerCapture(ev.pointerId);
    drag.current.active = false;
    document.body.style.cursor = pinHover.current ? "grab" : "";
    if (drag.current.moved > 0.005) sfx("notePlace"); // dropped somewhere new
  };

  /* ── note: click to pick up / put back ── */
  const onNoteClick = (ev: ThreeEvent<MouseEvent>) => {
    const s = useStore.getState();
    if (s.panel !== "experience") return; // first click opens the board
    ev.stopPropagation();
    s.set({ station: s.station === e.id ? null : e.id });
  };

  return (
    <>
      <group ref={note} position={[positions.get(e.id)!.x, positions.get(e.id)!.y, BOARD.surface + 0.004]} rotation={[0, 0, TILT[i]]}>
        <mesh
          onClick={onNoteClick}
          onPointerOver={(ev) => {
            if (useStore.getState().panel !== "experience") return;
            ev.stopPropagation();
            hover.current = true;
            setCursor(true);
          }}
          onPointerOut={() => {
            hover.current = false;
            setCursor(false);
          }}
          castShadow
        >
          <planeGeometry args={[NOTE.w, NOTE.h]} />
          <meshBasicMaterial map={tex} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
        {/* soft shadow behind the paper */}
        <mesh position={[0.008, -0.01, -0.002]} raycast={() => null}>
          <planeGeometry args={[NOTE.w, NOTE.h]} />
          <meshBasicMaterial color="#000" transparent opacity={0.28} />
        </mesh>
      </group>

      {/* push pin — the drag handle */}
      <group
        ref={pin}
        onPointerDown={onPinDown}
        onPointerMove={onPinMove}
        onPointerUp={onPinUp}
        onPointerOver={(ev) => {
          if (useStore.getState().panel !== "experience") return;
          ev.stopPropagation();
          pinHover.current = true;
          if (!drag.current.active) document.body.style.cursor = "grab";
        }}
        onPointerOut={() => {
          pinHover.current = false;
          if (!drag.current.active) document.body.style.cursor = "";
        }}
      >
        <mesh position={[0, 0, 0.012]} castShadow>
          <sphereGeometry args={[0.024, 20, 16]} />
          <meshStandardMaterial color="#d63b2f" roughness={0.35} metalness={0.1} />
        </mesh>
        <mesh position={[0, 0, -0.004]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.016, 0.014, 16]} />
          <meshStandardMaterial color="#b02e25" roughness={0.4} />
        </mesh>
        {/* larger invisible grab area */}
        <mesh position={[0, 0, 0.01]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </>
  );
}
