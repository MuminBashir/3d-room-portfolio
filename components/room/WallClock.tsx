"use client";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { useStore } from "@/lib/store";
import { istHours, shiftClock } from "@/lib/time";
import { C, setCursor, useAnim } from "../scenes/common";
import { fontVar, useCanvasTexture, type Draw } from "./textures";

const R = 0.3; // clock radius (m)
const POS: [number, number, number] = [-1.25, 2.3, -4 + 0.035];
const TAU = Math.PI * 2;

type Hand = "hour" | "minute";
/** How much clock time one full turn of each hand represents. */
const TURN_MS: Record<Hand, number> = { hour: 12 * 3600e3, minute: 3600e3 };

/** IST wall clock above the PC. Drag the hour or minute hand to change the time of day. */
export default function WallClock() {
  const hour = useRef<THREE.Group>(null);
  const minute = useRef<THREE.Group>(null);
  const second = useRef<THREE.Group>(null);
  const root = useRef<THREE.Group>(null);
  const hover = useRef<Hand | null>(null);
  const drag = useRef<{ hand: Hand; last: number } | null>(null);
  const plane = useMemo(() => new THREE.Plane(), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const getState = useThree((s) => s.get);
  const handMat = useMemo(
    () => ({
      hour: new THREE.MeshStandardMaterial({ color: "#1b232a", roughness: 0.4, metalness: 0.5 }),
      minute: new THREE.MeshStandardMaterial({ color: "#1b232a", roughness: 0.4, metalness: 0.5 }),
    }),
    [],
  );

  const drawFace: Draw = (g, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    g.fillStyle = "#eef1ec";
    g.beginPath();
    g.arc(cx, cy, w / 2, 0, TAU);
    g.fill();
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU;
      const major = i % 5 === 0;
      const r0 = w / 2 - 28;
      const r1 = r0 - (major ? 46 : 18);
      g.strokeStyle = major ? "#0b1118" : "#8a98a5";
      g.lineWidth = major ? 10 : 3;
      g.beginPath();
      g.moveTo(cx + Math.sin(a) * r0, cy - Math.cos(a) * r0);
      g.lineTo(cx + Math.sin(a) * r1, cy - Math.cos(a) * r1);
      g.stroke();
    }
    // 16 · 10 · 23 in Roman numerals, in inscription capitals
    g.fillStyle = "#4a5661";
    g.font = `600 30px ${fontVar("sign")}`;
    (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "3px";
    g.textAlign = "center";
    g.fillText("XVI·X·XXIII", cx, cy + 172);
    (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
  };
  const face = useCanvasTexture(768, 768, drawFace);
  // the script face is only used on canvases, so load it explicitly, then repaint
  useEffect(() => {
    document.fonts?.load(`600 30px ${fontVar("sign")}`).then(() => face.redraw(drawFace));
  }, [face]);

  // pointer angle around the clock centre, in the clock's own plane
  const angleAt = (ray: THREE.Ray) => {
    if (!root.current || !ray.intersectPlane(plane, hit)) return null;
    root.current.worldToLocal(hit);
    return Math.atan2(hit.y, hit.x);
  };

  useAnim(() => {
    const h = istHours();
    const sec = Math.floor((h * 3600) % 60); // the second hand ticks
    if (hour.current) hour.current.rotation.z = -((h % 12) / 12) * TAU;
    if (minute.current) minute.current.rotation.z = -(h % 1) * TAU;
    if (second.current) second.current.rotation.z = -(sec / 60) * TAU;
    const on = (k: Hand) => drag.current?.hand === k || hover.current === k;
    handMat.hour.color.set(on("hour") ? C.amber : "#1b232a");
    handMat.minute.color.set(on("minute") ? C.amber : "#1b232a");
  });

  const handOf = (e: ThreeEvent<PointerEvent>) => e.eventObject.userData.hand as Hand;
  const onDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (!root.current) return;
    const controls = getState().controls as unknown as { enabled: boolean } | null;
    if (controls) controls.enabled = false; // keep the room from orbiting while you turn a hand
    useStore.getState().set({ dragging: true });
    (e.target as unknown as Element).setPointerCapture(e.pointerId);
    const n = new THREE.Vector3(0, 0, 1).applyQuaternion(root.current.getWorldQuaternion(new THREE.Quaternion()));
    plane.setFromNormalAndCoplanarPoint(n, root.current.getWorldPosition(new THREE.Vector3()));
    const a = angleAt(e.ray);
    if (a !== null) drag.current = { hand: handOf(e), last: a };
    document.body.style.cursor = "grabbing";
  };
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    const d = drag.current;
    if (!d) return;
    e.stopPropagation();
    const a = angleAt(e.ray);
    if (a === null) return;
    let delta = a - d.last;
    if (delta > Math.PI) delta -= TAU;
    if (delta < -Math.PI) delta += TAU;
    d.last = a;
    shiftClock((-delta / TAU) * TURN_MS[d.hand]); // clockwise = forward in time
  };
  const onUp = (e: ThreeEvent<PointerEvent>) => {
    if (!drag.current) return;
    e.stopPropagation();
    (e.target as unknown as Element).releasePointerCapture(e.pointerId);
    drag.current = null;
    useStore.getState().set({ dragging: false });
    document.body.style.cursor = hover.current ? "grab" : "";
  };
  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    hover.current = handOf(e);
    if (!drag.current) document.body.style.cursor = "grab";
  };
  const onOut = () => {
    hover.current = null;
    if (!drag.current) document.body.style.cursor = "";
  };
  const grab = { onPointerDown: onDown, onPointerMove: onMove, onPointerUp: onUp, onPointerOver: onOver, onPointerOut: onOut };

  return (
    <group ref={root} position={POS}>
      {/* rim */}
      <mesh position={[0, 0, 0.012]} castShadow>
        <torusGeometry args={[R, 0.022, 16, 72]} />
        <meshStandardMaterial color="#20272e" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* face — click to zoom in */}
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          const s = useStore.getState();
          if (!s.clockFocus) s.set({ clockFocus: true, panel: null, intro: false });
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          if (!useStore.getState().clockFocus) setCursor(true);
        }}
        onPointerOut={() => setCursor(false)}
      >
        <circleGeometry args={[R, 64]} />
        <meshStandardMaterial map={face} roughness={0.6} />
      </mesh>

      {/* hour hand */}
      <group ref={hour} position={[0, 0, 0.012]}>
        <mesh position={[0, 0.07, 0]} material={handMat.hour} castShadow>
          <boxGeometry args={[0.022, 0.17, 0.006]} />
        </mesh>
        <mesh position={[0, 0.07, 0.004]} userData={{ hand: "hour" }} {...grab}>
          <planeGeometry args={[0.07, 0.2]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
      {/* minute hand */}
      <group ref={minute} position={[0, 0, 0.02]}>
        <mesh position={[0, 0.11, 0]} material={handMat.minute} castShadow>
          <boxGeometry args={[0.014, 0.25, 0.005]} />
        </mesh>
        {/* grab area only on the outer part, so the hour hand stays easy to grab near the centre */}
        <mesh position={[0, 0.19, 0.004]} userData={{ hand: "minute" }} {...grab}>
          <planeGeometry args={[0.06, 0.12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
      {/* second hand */}
      <group ref={second} position={[0, 0, 0.026]}>
        <mesh position={[0, 0.09, 0]} raycast={() => null}>
          <boxGeometry args={[0.005, 0.27, 0.003]} />
          <meshBasicMaterial color={C.amber} />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.016, 0.016, 0.01, 20]} />
        <meshStandardMaterial color={C.amber} metalness={0.6} />
      </mesh>
    </group>
  );
}
