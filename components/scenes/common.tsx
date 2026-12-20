"use client";
import { useFrame, type RootState } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useStore } from "@/lib/store";

export const C = {
  void: "#0B1118",
  panel: "#17232D",
  forest: "#142C25",
  signal: "#B7E38A",
  mint: "#6EE7B7",
  blue: "#75B9F2",
  amber: "#E6A15A",
  white: "#F2F4F0",
  slate: "#8A98A5",
  graphite: "#2B343C",
};

/**
 * useFrame with a motion-scaled delta (0 in low-motion mode). `raw` is the
 * real delta, for user-driven transitions such as camera moves.
 */
export function useAnim(cb: (state: RootState, delta: number, raw: number) => void) {
  useFrame((state, delta) => {
    const d = Math.min(delta, 0.05);
    cb(state, useStore.getState().reducedMotion ? 0 : d, d);
  });
}

/** Frame-rate independent damping factor. */
export const damp = (lambda: number, dt: number) => 1 - Math.exp(-lambda * dt);

/** Seeded random for deterministic layouts. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

let glowTex: THREE.Texture | null = null;
function getGlowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.25, "rgba(255,255,255,0.45)");
  grd.addColorStop(0.6, "rgba(255,255,255,0.08)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

export function Glow({
  color = C.mint,
  scale = 1,
  opacity = 0.6,
  position,
}: {
  color?: string;
  scale?: number;
  opacity?: number;
  position?: [number, number, number];
}) {
  const tex = useMemo(() => getGlowTexture(), []);
  return (
    <sprite position={position} scale={[scale, scale, scale]} raycast={() => null}>
      <spriteMaterial map={tex} color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  );
}

/** Small glowing packets travelling along a curve (instanced). */
export function FlowParticles({
  curve,
  count = 4,
  speed = 0.25,
  color = C.mint,
  size = 0.035,
  offset = 0,
}: {
  curve: THREE.Curve<THREE.Vector3>;
  count?: number;
  speed?: number;
  color?: string;
  size?: number;
  offset?: number;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const t = useRef(offset);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const p = useMemo(() => new THREE.Vector3(), []);
  useAnim((_, d) => {
    t.current += d * speed;
    const mesh = ref.current;
    if (!mesh) return;
    for (let i = 0; i < count; i++) {
      const u = (t.current + i / count) % 1;
      curve.getPointAt(u, p);
      const s = Math.sin(u * Math.PI);
      m.makeScale(s, s, s).setPosition(p);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[size, 10, 10]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </instancedMesh>
  );
}

export function setCursor(on: boolean) {
  if (typeof document !== "undefined") document.body.style.cursor = on ? "pointer" : "";
}
