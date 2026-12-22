"use client";
import { useRef } from "react";
import * as THREE from "three";
import { daylight, istHours } from "@/lib/time";
import { useAnim } from "../scenes/common";
import { useCanvasTexture } from "./textures";

/**
 * Evening "mood" lighting — a cool violet-blue wash over the desk corner, a
 * magenta LED glow on the back wall, and a warm fill on the floor — plus the
 * LED strips that cast it. Fades out as daylight comes in.
 * Positions are in the room-content space (same as the furniture).
 */
const LIGHTS = [
  // cool wash high in the desk corner (paints the left and back walls)
  { pos: [-3.2, 3.2, -3.2], color: "#6b6bff", intensity: 26, distance: 8, decay: 1.5 },
  // soft pink fill from the desk backlight: one wide source set well off the wall, so it tints evenly (no hotspots)
  { pos: [-1.25, 1.15, -2.95], color: "#ff4fa3", intensity: 1.1, distance: 3.2, decay: 1.2 },
  // magenta wash low on the wall beside the rack (kept off the board's face)
  { pos: [1.5, 0.9, -3.88], color: "#ff2d78", intensity: 6, distance: 3.2, decay: 1.6 },
  { pos: [2.6, 0.5, -3.3], color: "#ff3d6e", intensity: 7, distance: 3.5, decay: 1.6 },
  // warm fill over the floor and furniture
  { pos: [0.6, 3.0, 0.8], color: "#ffb38a", intensity: 9, distance: 9, decay: 1.4 },
] as const;
const DESK_LIGHTS = [1];

export default function AccentLights() {
  const lights = useRef<(THREE.PointLight | null)[]>([]);
  const strips = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const register = (i: number, m: THREE.MeshBasicMaterial | null) => {
    strips.current[i] = m;
  };
  const glows = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const registerGlow = (i: number, m: THREE.MeshBasicMaterial | null) => {
    glows.current[i] = m;
  };

  useAnim(() => {
    const night = 1 - daylight(istHours());
    lights.current.forEach((l, i) => {
      if (l) l.intensity = LIGHTS[i].intensity * (0.12 + night * 0.88);
    });
    strips.current.forEach((m) => {
      if (m) m.opacity = 0.35 + night * 0.65;
    });
    glows.current.forEach((m) => {
      if (m) m.opacity = 0.03 + night * 0.42;
    });
    // desk backlight: a slow RGB drift within the pink range
    const hue = 0.9 + 0.045 * Math.sin(performance.now() / 2400);
    strips.current[2]?.color.setHSL(hue, 0.85, 0.6).multiplyScalar(1.25);
    glows.current[0]?.color.setHSL(hue, 1, 0.6);
    for (const i of DESK_LIGHTS) lights.current[i]?.color.setHSL(hue, 1, 0.6);
  });

  return (
    <group>
      {LIGHTS.map((l, i) => (
        <pointLight
          key={i}
          ref={(r) => {
            lights.current[i] = r;
          }}
          position={l.pos as unknown as [number, number, number]}
          color={l.color}
          intensity={l.intensity}
          distance={l.distance}
          decay={l.decay}
        />
      ))}
      {/* LED strips (bright enough to bloom) */}
      <Strip i={0} register={register} position={[0.85, 1.32, -3.985]} size={[2.1, 0.012, 0.01]} color="#ff2d78" />
      <Strip i={1} register={register} position={[0.85, 2.78, -3.985]} size={[2.1, 0.012, 0.01]} color="#ff2d78" />
      {/* RGB strip along the desk's back edge, end to end, and its even wash up the wall */}
      <Strip i={2} register={register} position={[-1.25, 0.81, -3.888]} size={[2.76, 0.009, 0.014]} color="#ff4fa3" />
      <WallGlow register={registerGlow} i={0} position={[-1.25, 1.05, -3.988]} size={[3.0, 1.1]} color="#ff4fa3" falloff="band" />
      <Strip i={3} register={register} position={[2.35, 2.1, -3.35 + 0.43]} size={[0.74, 0.012, 0.012]} color="#8a5bff" />
    </group>
  );
}

function Strip({
  i,
  register,
  position,
  size,
  color,
}: {
  i: number;
  register: (i: number, m: THREE.MeshBasicMaterial | null) => void;
  position: [number, number, number];
  size: [number, number, number];
  color: string;
}) {
  const c = new THREE.Color(color).multiplyScalar(2.2); // > 1 so it blooms
  return (
    <mesh position={position} raycast={() => null}>
      <boxGeometry args={size} />
      <meshBasicMaterial
        ref={(m) => register(i, m)}
        color={c}
        toneMapped={false}
        transparent
      />
    </mesh>
  );
}

/** Soft additive light wash painted on a wall. */
function WallGlow({
  i,
  register,
  position,
  size,
  color,
  falloff,
}: {
  i: number;
  register: (i: number, m: THREE.MeshBasicMaterial | null) => void;
  position: [number, number, number];
  size: [number, number];
  color: string;
  falloff: "band" | "radial";
}) {
  const tex = useCanvasTexture(256, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    if (falloff === "radial") {
      const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      r.addColorStop(0, "rgba(255,255,255,0.9)");
      r.addColorStop(1, "rgba(255,255,255,0)");
      g.save();
      g.scale(1, h / w);
      g.fillStyle = r;
      g.fillRect(0, 0, w, w);
      g.restore();
      return;
    }
    // bright along the strip's line, fading up and down and toward the ends
    for (let x = 0; x < w; x++) {
      const ex = Math.pow(Math.min(1, Math.min(x, w - x) / (w * 0.12)), 0.7);
      const v = g.createLinearGradient(0, 0, 0, h);
      v.addColorStop(0, "rgba(255,255,255,0)");
      v.addColorStop(0.45, `rgba(255,255,255,${0.35 * ex})`);
      v.addColorStop(0.85, `rgba(255,255,255,${0.75 * ex})`);
      v.addColorStop(1, `rgba(255,255,255,${0.5 * ex})`);
      g.fillStyle = v;
      g.fillRect(x, 0, 1, h);
    }
  });
  return (
    <mesh position={position} raycast={() => null}>
      <planeGeometry args={size} />
      <meshBasicMaterial
        ref={(m) => register(i, m)}
        map={tex}
        color={color}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  );
}
