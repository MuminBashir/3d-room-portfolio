"use client";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useStore } from "@/lib/store";
import { daylight, istHours } from "@/lib/time";
import { damp, rng, useAnim } from "../scenes/common";
import { useCanvasTexture } from "./textures";

const WHITE = "#f1efeb";

/* ───────────────────────── IKEA-style desk ───────────────────────── */

/** A plain oak table top resting on two five-drawer ALEX-style units. */
export function IkeaDesk({
  x,
  y,
  z,
  w,
  d,
}: {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
}) {
  const unitX = w / 2 - 0.2;
  const unitZ = z + d / 2 - 0.32; // drawer fronts sit just behind the desk's front edge
  return (
    <group>
      <RoundedBox
        args={[w, 0.05, d]}
        radius={0.012}
        smoothness={3}
        position={[x, y, z]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#c59565" roughness={0.78} />
      </RoundedBox>
      {[-1, 1].map((s) => (
        <AlexUnit
          key={s}
          position={[x + s * unitX, 0, unitZ]}
          height={y - 0.025}
        />
      ))}
    </group>
  );
}

/** A white five-drawer unit with recessed hand grips (ALEX style). */
function AlexUnit({
  position,
  height,
}: {
  position: [number, number, number];
  height: number;
}) {
  const W = 0.36;
  const D = 0.58;
  const drawers = 5;
  const dh = (height - 0.03) / drawers;
  return (
    <group position={position}>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, height, D]} />
        <meshStandardMaterial color={WHITE} roughness={0.55} />
      </mesh>
      {Array.from({ length: drawers }).map((_, i) => {
        const cy = 0.02 + dh * i + dh / 2;
        return (
          <group key={i} position={[0, cy, D / 2]}>
            <RoundedBox
              args={[W - 0.012, dh - 0.008, 0.016]}
              radius={0.003}
              smoothness={2}
              position={[0, 0, 0.006]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial color="#f6f5f2" roughness={0.45} />
            </RoundedBox>
            {/* recessed grip cut into the top edge */}
            <mesh position={[0, dh / 2 - 0.022, 0.0145]}>
              <boxGeometry args={[0.11, 0.022, 0.002]} />
              <meshStandardMaterial color="#b9b6b0" roughness={0.8} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/* ───────────────────────── Gaming chair ───────────────────────── */

/**
 * Gaming chair. Hold and drag left/right on it to swivel the seat; it follows
 * smoothly and keeps a little momentum after you let go. The base stays put.
 */
export function GamingChair({
  position,
  rotY = 0,
}: {
  position: [number, number, number];
  rotY?: number;
}) {
  const upper = useRef<THREE.Group>(null);
  const spin = useRef({
    angle: 0,
    target: 0,
    vel: 0,
    held: false,
    lastX: 0,
    lastT: 0,
  });

  useAnim((_, __, raw) => {
    const s = spin.current;
    if (!s.held && Math.abs(s.vel) > 0.001) {
      // coast after release, easing to a stop
      s.target += s.vel * raw;
      s.vel *= Math.exp(-3.5 * raw);
    }
    s.angle = THREE.MathUtils.lerp(s.angle, s.target, damp(14, raw));
    if (upper.current) upper.current.rotation.y = s.angle;
  });

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const s = spin.current;
    s.held = true;
    s.vel = 0;
    s.lastX = e.clientX;
    s.lastT = performance.now();
    useStore.getState().set({ dragging: true }); // pause camera orbit while swivelling
    document.body.style.cursor = "grabbing";
    const move = (ev: PointerEvent) => {
      const now = performance.now();
      const dx = ev.clientX - s.lastX;
      const dt = Math.max(1, now - s.lastT) / 1000;
      const d = dx * 0.012;
      s.target += d;
      s.vel = THREE.MathUtils.lerp(s.vel, d / dt, 0.5);
      s.lastX = ev.clientX;
      s.lastT = now;
    };
    const up = () => {
      s.held = false;
      if (performance.now() - s.lastT > 80) s.vel = 0; // held still before letting go: no fling
      s.vel = THREE.MathUtils.clamp(s.vel, -8, 8);
      useStore.getState().set({ dragging: false });
      document.body.style.cursor = "";
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const black = (
    <meshStandardMaterial color="#17191d" roughness={0.55} metalness={0.05} />
  );
  const accent = <meshStandardMaterial color="#ecebe7" roughness={0.5} />;
  const chrome = (
    <meshStandardMaterial color="#9aa3ab" roughness={0.25} metalness={0.9} />
  );
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* five-star base with casters */}
      {Array.from({ length: 5 }).map((_, i) => {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <mesh
              position={[0.17, 0.085, 0]}
              rotation={[0, 0, -0.12]}
              castShadow
            >
              <boxGeometry args={[0.32, 0.035, 0.05]} />
              {black}
            </mesh>
            <mesh
              position={[0.33, 0.035, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              castShadow
            >
              <cylinderGeometry args={[0.03, 0.03, 0.035, 16]} />
              <meshStandardMaterial color="#0f1013" roughness={0.4} />
            </mesh>
          </group>
        );
      })}
      <mesh position={[0, 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.07, 0.05, 20]} />
        {black}
      </mesh>
      <mesh position={[0, 0.27, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 0.32, 14]} />
        {chrome}
      </mesh>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.16, 16]} />
        {black}
      </mesh>
      <mesh position={[0, 0.44, 0]}>
        <boxGeometry args={[0.24, 0.04, 0.26]} />
        {black}
      </mesh>

      {/* everything above the gas lift swivels */}
      <group
        ref={upper}
        onPointerDown={onDown}
        onClick={(e) => e.stopPropagation()}
        onPointerOver={(e) => {
          e.stopPropagation();
          if (!spin.current.held) document.body.style.cursor = "grab";
        }}
        onPointerOut={() => {
          if (!spin.current.held) document.body.style.cursor = "";
        }}
      >
        {/* seat with raised side bolsters */}
        <RoundedBox
          args={[0.5, 0.09, 0.5]}
          radius={0.035}
          smoothness={3}
          position={[0, 0.5, 0]}
          castShadow
          receiveShadow
        >
          {black}
        </RoundedBox>
        {[-1, 1].map((s) => (
          <RoundedBox
            key={s}
            args={[0.08, 0.07, 0.5]}
            radius={0.03}
            smoothness={3}
            position={[s * 0.235, 0.56, 0]}
            castShadow
          >
            {accent}
          </RoundedBox>
        ))}

        {/* armrests */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.31, 0, 0.02]}>
            <mesh position={[0, 0.6, 0]} castShadow>
              <boxGeometry args={[0.035, 0.2, 0.05]} />
              {black}
            </mesh>
            <RoundedBox
              args={[0.08, 0.03, 0.26]}
              radius={0.012}
              smoothness={2}
              position={[0, 0.71, -0.02]}
              castShadow
            >
              <meshStandardMaterial color="#202328" roughness={0.7} />
            </RoundedBox>
          </group>
        ))}

        {/* tall racing-style backrest with wings, headrest and lumbar pillows */}
        <group position={[0, 0.55, 0.24]} rotation={[0.16, 0, 0]}>
          <RoundedBox
            args={[0.46, 0.86, 0.09]}
            radius={0.04}
            smoothness={3}
            position={[0, 0.45, 0]}
            castShadow
          >
            {black}
          </RoundedBox>
          {/* side wings */}
          {[-1, 1].map((s) => (
            <RoundedBox
              key={s}
              args={[0.09, 0.66, 0.13]}
              radius={0.035}
              smoothness={3}
              position={[s * 0.25, 0.38, -0.02]}
              rotation={[0, s * 0.25, 0]}
              castShadow
            >
              {accent}
            </RoundedBox>
          ))}
          {/* shoulder / head section */}
          <RoundedBox
            args={[0.36, 0.2, 0.095]}
            radius={0.04}
            smoothness={3}
            position={[0, 0.92, 0]}
            castShadow
          >
            {black}
          </RoundedBox>
          {/* harness slots */}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.09, 0.8, -0.049]}>
              <boxGeometry args={[0.05, 0.022, 0.002]} />
              <meshStandardMaterial color="#050607" />
            </mesh>
          ))}
          {/* centre panel stitching */}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.12, 0.42, -0.0455]}>
              <boxGeometry args={[0.006, 0.6, 0.001]} />
              <meshStandardMaterial
                color="#6ee7b7"
                emissive="#6ee7b7"
                emissiveIntensity={0.15}
              />
            </mesh>
          ))}
          <RoundedBox
            args={[0.26, 0.11, 0.07]}
            radius={0.035}
            smoothness={3}
            position={[0, 0.88, -0.07]}
            castShadow
          >
            {black}
          </RoundedBox>
          <RoundedBox
            args={[0.34, 0.14, 0.07]}
            radius={0.04}
            smoothness={3}
            position={[0, 0.2, -0.07]}
            castShadow
          >
            {black}
          </RoundedBox>
        </group>
      </group>
    </group>
  );
}

/** A soft round rug. */
export function RoundRug({
  position,
  radius = 0.8,
}: {
  position: [number, number, number];
  radius?: number;
}) {
  const tex = useCanvasTexture(512, 512, (g, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    g.fillStyle = "#cfc8bf";
    g.beginPath();
    g.arc(cx, cy, w / 2, 0, Math.PI * 2);
    g.fill();
    const r = rng(21);
    for (let i = 0; i < 9000; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * (w / 2 - 4);
      g.fillStyle =
        r() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(60,50,40,0.07)";
      g.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 3, 3);
    }
    g.strokeStyle = "rgba(90,80,70,0.25)";
    g.lineWidth = 5;
    for (const k of [0.92, 0.86]) {
      g.beginPath();
      g.arc(cx, cy, (w / 2) * k, 0, Math.PI * 2);
      g.stroke();
    }
  });
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[radius, 64]} />
      <meshStandardMaterial
        map={tex}
        roughness={1}
        transparent
        alphaTest={0.5}
      />
    </mesh>
  );
}

/* ───────────────────────── Desk accessories ───────────────────────── */

/** Wooden monitor shelf that lifts the screen. */
export function MonitorRiser({
  position,
  w = 1.0,
}: {
  position: [number, number, number];
  w?: number;
}) {
  return (
    <group position={position}>
      <RoundedBox
        args={[w, 0.022, 0.26]}
        radius={0.006}
        smoothness={2}
        position={[0, 0.09, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#b98657" roughness={0.5} />
      </RoundedBox>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (w / 2 - 0.03), 0.04, 0]} castShadow>
          <boxGeometry args={[0.03, 0.08, 0.24]} />
          <meshStandardMaterial color={WHITE} roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

/** Screen light bar clipped on the top of the monitor, washing the desk below. */
export function MonitorLightBar({
  position,
  length = 0.5,
}: {
  position: [number, number, number];
  length?: number;
}) {
  const target = useMemo(() => new THREE.Object3D(), []);
  const light = useRef<THREE.SpotLight>(null);
  const strip = useRef<THREE.MeshBasicMaterial>(null);
  useAnim(() => {
    const night = 1 - daylight(istHours());
    if (light.current) light.current.intensity = 0.35 + night * 1.0;
    if (strip.current) strip.current.color.setScalar(0.6 + night * 0.5);
  });
  return (
    <group position={position}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.016, 0.016, length, 20]} />
        <meshStandardMaterial
          color="#25282d"
          roughness={0.35}
          metalness={0.6}
        />
      </mesh>
      {/* the glowing underside, facing forward and down */}
      <mesh position={[0, -0.008, 0.009]} rotation={[0.6, 0, 0]}>
        <boxGeometry args={[length - 0.04, 0.004, 0.012]} />
        <meshBasicMaterial ref={strip} color="#fff3dc" toneMapped={false} />
      </mesh>
      {/* clip that hooks over the back of the monitor */}
      <mesh position={[0, -0.03, -0.03]}>
        <boxGeometry args={[0.05, 0.05, 0.03]} />
        <meshStandardMaterial color="#25282d" roughness={0.4} metalness={0.5} />
      </mesh>
      <primitive object={target} position={[0, -0.9, 0.42]} />
      <spotLight
        ref={light}
        target={target}
        color="#ffe8c8"
        angle={0.75}
        penumbra={0.9}
        distance={1.6}
        decay={1.4}
        position={[0, -0.02, 0.02]}
      />
    </group>
  );
}

/** A compact bookshelf speaker. */
export function Speaker({
  position,
  rotY = 0,
}: {
  position: [number, number, number];
  rotY?: number;
}) {
  const metal = <meshStandardMaterial color="#1c1e22" roughness={0.4} metalness={0.7} />;
  const STAND = 0.085;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* desk stand: base plate, twin posts, a top plate tilted back a little, and a rubber isolation pad */}
      <RoundedBox args={[0.15, 0.008, 0.17]} radius={0.003} smoothness={2} position={[0, 0.004, 0]} castShadow receiveShadow>
        {metal}
      </RoundedBox>
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * 0.05, STAND / 2, -0.02]} castShadow>
          <cylinderGeometry args={[0.008, 0.008, STAND, 14]} />
          {metal}
        </mesh>
      ))}
      <group position={[0, STAND, 0]} rotation={[-0.1, 0, 0]}>
        <RoundedBox args={[0.15, 0.008, 0.17]} radius={0.003} smoothness={2} castShadow receiveShadow>
          {metal}
        </RoundedBox>
        <mesh position={[0, 0.006, 0]}>
          <boxGeometry args={[0.13, 0.004, 0.15]} />
          <meshStandardMaterial color="#2a2c30" roughness={1} />
        </mesh>
      <group position={[0, 0.008, 0]}>
      <RoundedBox
        args={[0.14, 0.24, 0.17]}
        radius={0.01}
        smoothness={2}
        position={[0, 0.12, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={WHITE} roughness={0.45} />
      </RoundedBox>
      <mesh position={[0, 0.12, 0.0855]}>
        <planeGeometry args={[0.125, 0.225]} />
        <meshStandardMaterial color="#2a2d31" roughness={0.6} />
      </mesh>
      {/* woofer */}
      <mesh position={[0, 0.085, 0.087]}>
        <ringGeometry args={[0.042, 0.05, 40]} />
        <meshStandardMaterial color="#8b9198" roughness={0.3} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.085, 0.082]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.042, 0.012, 40, 1, true]} />
        <meshStandardMaterial
          color="#141518"
          roughness={0.7}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, 0.085, 0.0885]}>
        <circleGeometry args={[0.012, 24]} />
        <meshStandardMaterial color="#3a3e44" roughness={0.3} metalness={0.5} />
      </mesh>
      {/* tweeter */}
      <mesh position={[0, 0.185, 0.087]}>
        <ringGeometry args={[0.014, 0.02, 32]} />
        <meshStandardMaterial color="#8b9198" roughness={0.3} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.185, 0.088]}>
        <sphereGeometry args={[0.012, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#1b1d20" roughness={0.3} />
      </mesh>
      <mesh position={[0.05, 0.02, 0.0875]}>
        <circleGeometry args={[0.003, 10]} />
        <meshBasicMaterial color="#6ee7b7" toneMapped={false} />
      </mesh>
      </group>
      </group>
    </group>
  );
}

/** Large desk mat under the keyboard and mouse. */
export function DeskMat({
  position,
  size,
}: {
  position: [number, number, number];
  size: [number, number];
}) {
  return (
    <group position={position}>
      <RoundedBox
        args={[size[0], 0.004, size[1]]}
        radius={0.002}
        smoothness={2}
        position={[0, 0.002, 0]}
        receiveShadow
      >
        <meshStandardMaterial color="#26292e" roughness={0.95} />
      </RoundedBox>
      {/* stitched edge */}
      {[
        [0, size[1] / 2 - 0.006, size[0] - 0.012, 0.003],
        [0, -size[1] / 2 + 0.006, size[0] - 0.012, 0.003],
        [size[0] / 2 - 0.006, 0, 0.003, size[1] - 0.012],
        [-size[0] / 2 + 0.006, 0, 0.003, size[1] - 0.012],
      ].map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, 0.0043, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w, d]} />
          <meshStandardMaterial color="#4a4f57" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/** A saucer for the coffee cup. */
export function Saucer({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.005, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.085, 0.06, 0.01, 64]} />
        <meshPhysicalMaterial
          color="#f6f4ef"
          roughness={0.2}
          clearcoat={1}
          clearcoatRoughness={0.06}
        />
      </mesh>
      <mesh position={[0, 0.0102, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.05, 0.08, 64]} />
        <meshPhysicalMaterial
          color="#ece8e1"
          roughness={0.2}
          clearcoat={1}
          clearcoatRoughness={0.06}
        />
      </mesh>
    </group>
  );
}

/** Small white pot with a green plant: a round-leaf pilea or a succulent. */
export function SmallPlant({
  position,
  kind = "pilea",
  scale = 1,
}: {
  position: [number, number, number];
  kind?: "pilea" | "succulent";
  scale?: number;
}) {
  const leaves = useMemo(() => {
    const r = rng(kind === "pilea" ? 5 : 8);
    return Array.from({ length: kind === "pilea" ? 11 : 14 }, (_, i) => ({
      a: i * 2.39 + r() * 0.4,
      h: 0.05 + r() * 0.07,
      t: 0.5 + r() * 0.5,
      s: 0.7 + r() * 0.5,
    }));
  }, [kind]);
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.035, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.045, 0.036, 0.07, 28]} />
        <meshStandardMaterial color="#f4f2ee" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.068, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.041, 24]} />
        <meshStandardMaterial color="#3b2a1e" roughness={1} />
      </mesh>
      {kind === "pilea"
        ? leaves.map((l, i) => (
            <group key={i} position={[0, 0.068, 0]} rotation={[0, l.a, 0]}>
              <mesh position={[0, l.h / 2, 0.012]} rotation={[0.35, 0, 0]}>
                <cylinderGeometry args={[0.0015, 0.0015, l.h, 4]} />
                <meshStandardMaterial color="#5c7a45" />
              </mesh>
              <mesh
                position={[0, l.h, 0.03]}
                rotation={[l.t, 0, 0]}
                scale={l.s}
                castShadow
              >
                <cylinderGeometry args={[0.022, 0.022, 0.002, 18]} />
                <meshStandardMaterial
                  color={i % 2 ? "#4f8f4a" : "#3f7d3f"}
                  roughness={0.6}
                />
              </mesh>
            </group>
          ))
        : leaves.map((l, i) => (
            <group key={i} position={[0, 0.07, 0]} rotation={[0, l.a, 0]}>
              <mesh
                position={[0, 0.02, 0.012 + (i % 3) * 0.008]}
                rotation={[0.5 + (i % 3) * 0.3, 0, 0]}
                scale={[0.6, 1, 0.45]}
                castShadow
              >
                <coneGeometry args={[0.014, 0.05 + (i % 3) * 0.01, 8]} />
                <meshStandardMaterial
                  color={i % 2 ? "#6fa37a" : "#5b9467"}
                  roughness={0.5}
                />
              </mesh>
            </group>
          ))}
    </group>
  );
}

/* ───────────────────────── Laptop ───────────────────────── */

const CLIP = "QdBZY2fkU-0"; // GTA VI – Trailer 1 (Rockstar Games, YouTube)
const CLIP_SRC = `https://www.youtube-nocookie.com/embed/${CLIP}?autoplay=1&mute=1&loop=1&playlist=${CLIP}&controls=0&modestbranding=1&playsinline=1&rel=0&iv_load_policy=3&disablekb=1`;

/** Aluminium laptop riser: a tilted platform on a slim frame, with a front lip. */
export function LaptopStand({
  position,
  rotY = 0,
  children,
}: {
  position: [number, number, number];
  rotY?: number;
  children?: React.ReactNode;
}) {
  const TILT = 0.26;
  const D = 0.28;
  const front = 0.04;
  const centreY = front + (D / 2) * Math.sin(TILT);
  const alu = (
    <meshStandardMaterial color="#b9bdc3" roughness={0.45} metalness={0.6} />
  );
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <RoundedBox
        args={[0.3, 0.008, D]}
        radius={0.003}
        smoothness={2}
        position={[0, centreY, 0]}
        rotation={[TILT, 0, 0]}
        castShadow
        receiveShadow
      >
        {alu}
      </RoundedBox>
      {/* frame */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh
            position={[
              s * 0.12,
              (centreY + D * 0.45 * Math.sin(TILT)) / 2 + 0.01,
              -D * 0.42,
            ]}
            castShadow
          >
            <boxGeometry
              args={[0.022, centreY + D * 0.45 * Math.sin(TILT), 0.022]}
            />
            {alu}
          </mesh>
          <mesh position={[s * 0.12, 0.004, -0.02]}>
            <boxGeometry args={[0.03, 0.008, D * 0.9]} />
            {alu}
          </mesh>
        </group>
      ))}
      {/* front lip */}
      <mesh
        position={[0, front + 0.005, D / 2 - 0.004]}
        rotation={[TILT, 0, 0]}
      >
        <boxGeometry args={[0.24, 0.016, 0.006]} />
        {alu}
      </mesh>
      <group position={[0, centreY + 0.005, 0]} rotation={[TILT, 0, 0]}>
        {children}
      </group>
    </group>
  );
}

/** Open laptop with a game trailer looping silently on its screen. */
export function Laptop({
  position,
  rotY = 0,
  scale = 1,
}: {
  position?: [number, number, number];
  rotY?: number;
  scale?: number;
}) {
  const reduced = useStore((s) => s.reducedMotion);
  const screen = useRef<THREE.Mesh>(null);
  const W = 0.32;
  const D = 0.22;
  const SW = 0.296;
  const SH = 0.18;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      <RoundedBox
        args={[W, 0.012, D]}
        radius={0.005}
        smoothness={2}
        position={[0, 0.006, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#c9ccd1"
          roughness={0.45}
          metalness={0.55}
        />
      </RoundedBox>
      <mesh position={[0, 0.0122, -0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W - 0.03, 0.1]} />
        <meshStandardMaterial color="#1d1f23" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.0122, 0.065]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.11, 0.065]} />
        <meshStandardMaterial
          color="#b9bcc1"
          roughness={0.25}
          metalness={0.6}
        />
      </mesh>
      {/* lid, hinged on the back edge */}
      <group position={[0, 0.012, -D / 2]} rotation={[-0.52, 0, 0]}>
        <RoundedBox
          args={[W, 0.21, 0.007]}
          radius={0.004}
          smoothness={2}
          position={[0, 0.105, -0.0035]}
          castShadow
        >
          <meshStandardMaterial
            color="#c9ccd1"
            roughness={0.45}
            metalness={0.55}
          />
        </RoundedBox>
        <mesh position={[0, 0.108, 0.0002]}>
          <planeGeometry args={[W - 0.012, 0.2]} />
          <meshStandardMaterial color="#0b0c0e" roughness={0.2} />
        </mesh>
        <mesh ref={screen} position={[0, 0.11, 0.0006]}>
          <planeGeometry args={[SW, SH]} />
          <meshBasicMaterial color="#141a24" toneMapped={false} />
        </mesh>
        {!reduced && (
          <ScreenVideo target={screen} w={SW} h={SH} src={CLIP_SRC} />
        )}
      </group>
    </group>
  );
}

/**
 * Shows an iframe on a 3D rectangle: the iframe lives in a DOM layer over the
 * canvas and is warped every frame (CSS matrix3d) onto the rectangle's
 * projected corners. Hidden when the rectangle faces away or something is in front of it.
 */
function ScreenVideo({
  target,
  w,
  h,
  src,
}: {
  target: React.RefObject<THREE.Mesh | null>;
  w: number;
  h: number;
  src: string;
}) {
  const PX_W = 640;
  const PX_H = Math.round((PX_W * h) / w);
  const el = useRef<HTMLDivElement | null>(null);
  const frame = useRef(0);
  const blocked = useRef(false);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  useEffect(() => {
    const host = gl.domElement.parentElement;
    if (!host) return;
    const layer = document.createElement("div");
    layer.style.cssText = `position:absolute;left:0;top:0;width:${PX_W}px;height:${PX_H}px;transform-origin:0 0;pointer-events:none;overflow:hidden;background:#000;visibility:hidden;z-index:1`;
    const iframe = document.createElement("iframe");
    iframe.src = src;
    iframe.title = "Game trailer";
    iframe.allow = "autoplay; encrypted-media; picture-in-picture";
    iframe.tabIndex = -1;
    iframe.setAttribute("aria-hidden", "true");
    // slight zoom crops YouTube's title / logo overlays
    iframe.style.cssText = `border:0;width:${PX_W}px;height:${PX_H}px;pointer-events:none;transform:scale(1.32);transform-origin:50% 50%`;
    layer.appendChild(iframe);
    host.appendChild(layer);
    el.current = layer;
    return () => {
      layer.remove();
      el.current = null;
    };
  }, [gl, src, PX_W, PX_H]);

  useFrame(({ camera, size }) => {
    const layer = el.current;
    const mesh = target.current;
    if (!layer || !mesh) return;
    mesh.updateWorldMatrix(true, false);

    // facing the camera?
    tmp.n.set(0, 0, 1).transformDirection(mesh.matrixWorld);
    mesh.getWorldPosition(tmp.c);
    const facing = tmp.n.dot(tmp.p.copy(camera.position).sub(tmp.c)) > 0;

    // something between the camera and the screen? (checked every few frames)
    if (frame.current++ % 6 === 0) {
      const dist = camera.position.distanceTo(tmp.c);
      tmp.ray.set(
        camera.position,
        tmp.p.copy(tmp.c).sub(camera.position).normalize(),
      );
      tmp.ray.far = dist - 0.01;
      blocked.current = tmp.ray
        .intersectObjects(scene.children, true)
        .some(
          (hit) =>
            hit.object !== mesh &&
            (hit.object as THREE.Mesh).isMesh &&
            hit.object.visible,
        );
    }

    tmp.corners[0].set(-w / 2, h / 2, 0);
    tmp.corners[1].set(w / 2, h / 2, 0);
    tmp.corners[2].set(w / 2, -h / 2, 0);
    tmp.corners[3].set(-w / 2, -h / 2, 0);
    const pts: number[] = [];
    let behind = false;
    for (const c of tmp.corners) {
      tmp.p.copy(c).applyMatrix4(mesh.matrixWorld).project(camera);
      if (tmp.p.z > 1) behind = true;
      pts.push(
        ((tmp.p.x + 1) / 2) * size.width,
        ((1 - tmp.p.y) / 2) * size.height,
      );
    }
    if (!facing || behind || blocked.current) {
      layer.style.visibility = "hidden";
      return;
    }
    layer.style.visibility = "visible";
    layer.style.transform = quadTransform(PX_W, PX_H, pts);
  });

  return null;
}

/* scratch objects for ScreenVideo (one laptop in the room) */
const tmp = {
  corners: [
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
  ],
  p: new THREE.Vector3(),
  n: new THREE.Vector3(),
  c: new THREE.Vector3(),
  ray: new THREE.Raycaster(),
};

/* ── rect → quad projective transform (CSS matrix3d) ── */
type M3 = number[];
const adj = (m: M3): M3 => [
  m[4] * m[8] - m[5] * m[7],
  m[2] * m[7] - m[1] * m[8],
  m[1] * m[5] - m[2] * m[4],
  m[5] * m[6] - m[3] * m[8],
  m[0] * m[8] - m[2] * m[6],
  m[2] * m[3] - m[0] * m[5],
  m[3] * m[7] - m[4] * m[6],
  m[1] * m[6] - m[0] * m[7],
  m[0] * m[4] - m[1] * m[3],
];
const mul = (a: M3, b: M3): M3 => {
  const c: M3 = [];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      c[3 * i + j] =
        a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j];
  return c;
};
const mulv = (m: M3, v: number[]) => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];
function basis(p: number[]): M3 {
  const m = [p[0], p[2], p[4], p[1], p[3], p[5], 1, 1, 1];
  const v = mulv(adj(m), [p[6], p[7], 1]);
  return mul(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]);
}
function quadTransform(w: number, h: number, dst: number[]) {
  const t = mul(basis(dst), adj(basis([0, 0, w, 0, w, h, 0, h])));
  const k = t[8];
  const n = t.map((x) => x / k);
  return `matrix3d(${n[0]},${n[3]},0,${n[6]},${n[1]},${n[4]},0,${n[7]},0,0,1,0,${n[2]},${n[5]},0,${n[8]})`;
}
