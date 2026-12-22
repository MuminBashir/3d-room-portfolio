"use client";
import { useRef, type ReactNode } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import { useStore } from "@/lib/store";
import { Glow, damp, setCursor, useAnim } from "../scenes/common";
import Interactive from "./Interactive";
import { useCanvasTexture } from "./textures";

/*
 * A triangular (A-frame) display shelf, widest at the bottom, with four small
 * chibi-style anime figures. Figures are 1 unit tall in their own space and
 * scaled down onto the shelf.
 */

const H = 1.7; // shelf height
const BASE_W = 1.25; // width at the floor
const DEPTH = 0.34;
const TIERS = [0.06, 0.5, 0.92, 1.3];
const widthAt = (y: number) => BASE_W * (1 - y / (H + 0.12));
const triangle = (() => {
  const s = new THREE.Shape();
  s.moveTo(-BASE_W / 2 + 0.03, 0);
  s.lineTo(BASE_W / 2 - 0.03, 0);
  s.lineTo(0, H);
  s.closePath();
  return s;
})();

/** Placement (furniture space): tucked into the back-left corner, turned 45° so its back spans the corner. */
export const SHELF = { pos: new THREE.Vector3(-3.42, 0, -3.42), rotY: Math.PI / 4 };

export const FIGURES = [
  { id: "zoro", name: "Zoro", tier: 0, x: -0.25, rotY: 0.25 },
  { id: "tanjiro", name: "Tanjiro", tier: 0, x: 0.25, rotY: -0.25 },
  { id: "goku", name: "Goku", tier: 1, x: -0.17, rotY: 0.2 },
  { id: "levi", name: "Levi", tier: 1, x: 0.17, rotY: -0.2 },
  { id: "deadpool", name: "Deadpool", tier: 2, x: 0, rotY: 0 },
] as const;
export type FigureId = (typeof FIGURES)[number]["id"];

const shelfToRoom = (x: number, y: number, z: number) =>
  new THREE.Vector3(x, y, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), SHELF.rotY).add(SHELF.pos);
const FRONT = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), SHELF.rotY);

/** Camera views (furniture space): the whole shelf, or one figure up close. */
export function shelfView(figure: string | null) {
  const f = FIGURES.find((x) => x.id === figure);
  if (!f) return { target: shelfToRoom(0, 0.78, 0), dir: FRONT.clone().setY(0.28), dist: 2.7, centred: true };
  return { target: shelfToRoom(f.x, TIERS[f.tier] + 0.025 + S * 0.5, 0.03), dir: FRONT.clone().setY(0.18), dist: 0.7, centred: true };
}

export default function AnimeShelf() {
  const wood = <meshStandardMaterial color="#c59565" roughness={0.6} />;
  const frame = <meshStandardMaterial color="#f1efeb" roughness={0.5} />;
  const legLen = Math.hypot(BASE_W / 2, H);
  const legAngle = Math.atan2(BASE_W / 2, H);
  return (
    <Interactive id="figures" position={[SHELF.pos.x, 0, SHELF.pos.z]} rotation={[0, SHELF.rotY, 0]} labelAt={[0, H + 0.25, 0]} lift={0.02}>
      {/* A-frame sides, front and back */}
      {[-1, 1].map((s) =>
        [-1, 1].map((f) => (
          <mesh key={`${s}${f}`} position={[(s * BASE_W) / 4, H / 2, (f * (DEPTH - 0.03)) / 2]} rotation={[0, 0, s * legAngle]} castShadow>
            <boxGeometry args={[0.05, legLen, 0.045]} />
            {frame}
          </mesh>
        )),
      )}
      {/* shelves, narrowing as they go up */}
      {TIERS.map((y, i) => (
        <group key={i}>
          <RoundedBox args={[widthAt(y) - 0.02, 0.025, DEPTH]} radius={0.006} smoothness={2} position={[0, y + 0.0125, 0]} castShadow receiveShadow>
            {wood}
          </RoundedBox>
          {/* warm LED under the lip of each shelf above the first */}
          {i > 0 && (
            <mesh position={[0, y - 0.002, DEPTH / 2 - 0.02]}>
              <boxGeometry args={[widthAt(y) - 0.12, 0.004, 0.006]} />
              <meshBasicMaterial color="#ffd7a8" toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
      {/* triangular back panel */}
      <mesh position={[0, 0, -DEPTH / 2 + 0.008]} receiveShadow>
        <shapeGeometry args={[triangle]} />
        <meshStandardMaterial color="#c59565" roughness={0.7} side={THREE.DoubleSide} />
      </mesh>
      <pointLight position={[0, 1.0, 0.45]} color="#ffd2a0" intensity={0.8} distance={1.6} />
      {/* small cap at the apex */}
      <mesh position={[0, H + 0.01, 0]} castShadow>
        <boxGeometry args={[0.08, 0.03, DEPTH - 0.02]} />
        {frame}
      </mesh>

      {/* figures */}
      {FIGURES.map((f) => {
        const Fig = { zoro: Zoro, tanjiro: Tanjiro, goku: Goku, levi: Levi, deadpool: Deadpool }[f.id];
        return (
          <Turntable key={f.id} id={f.id} position={[f.x, TIERS[f.tier] + 0.025, 0.03]} rotY={f.rotY}>
            <Fig position={[0, 0, 0]} rotY={0} />
          </Turntable>
        );
      })}
    </Interactive>
  );
}

/** Holds a figure; at the shelf, click it to look closer — the selected one turns slowly on its base. */
function Turntable({ id, position, rotY, children }: { id: FigureId; position: [number, number, number]; rotY: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useAnim((_, d, raw) => {
    const s = useStore.getState();
    if (!g.current) return;
    if (s.panel === "figures" && s.figure === id) {
      g.current.rotation.y += (d > 0 ? d : raw) * 0.6;
    } else {
      // ease back to facing forward (shortest way round)
      const r = g.current.rotation.y;
      const target = rotY + Math.round((r - rotY) / (Math.PI * 2)) * Math.PI * 2;
      g.current.rotation.y = THREE.MathUtils.lerp(r, target, damp(4, raw));
    }
  });
  return (
    <group
      ref={g}
      position={position}
      rotation={[0, rotY, 0]}
      onClick={(e) => {
        const s = useStore.getState();
        if (s.panel !== "figures") return; // first click zooms to the shelf
        e.stopPropagation();
        s.set({ figure: s.figure === id ? null : id });
      }}
      onPointerOver={(e) => {
        if (useStore.getState().panel !== "figures") return;
        e.stopPropagation();
        setCursor(true);
      }}
      onPointerOut={() => setCursor(false)}
    >
      {children}
    </group>
  );
}

/* ───────────────────────── figure kit ───────────────────────── */

const SKIN = "#f3cfb3";
const S = 0.33; // figure height on the shelf (m)

type Outfit = { top: ReactNode; legs: ReactNode; boots: ReactNode; arms?: ReactNode; skin?: string };

const mat = (color: string, rough = 0.45, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => (
  <meshStandardMaterial color={color} roughness={rough} {...extra} />
);

/** Shared chibi body: display base, legs, torso, arms, big head with eyes. Hair and props come from children. */
function Body({ position, rotY, outfit, children, eyes = "#1b1b1f", eyeGlow, face = true }: { position: [number, number, number]; rotY: number; outfit: Outfit; children?: ReactNode; eyes?: string; eyeGlow?: boolean; face?: boolean }) {
  const skin = outfit.skin ?? SKIN;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={S}>
      {/* display base */}
      <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.27, 0.29, 0.04, 40]} />
        <meshStandardMaterial color="#121316" roughness={0.25} metalness={0.4} />
      </mesh>
      {/* legs + boots */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.08, 0, 0]}>
          <mesh position={[0, 0.19, 0]} castShadow>
            <cylinderGeometry args={[0.065, 0.07, 0.24, 14]} />
            {outfit.legs}
          </mesh>
          <RoundedBox args={[0.12, 0.07, 0.17]} radius={0.03} smoothness={2} position={[0, 0.075, 0.02]} castShadow>
            {outfit.boots}
          </RoundedBox>
        </group>
      ))}
      {/* torso */}
      <RoundedBox args={[0.32, 0.3, 0.2]} radius={0.07} smoothness={3} position={[0, 0.44, 0]} castShadow>
        {outfit.top}
      </RoundedBox>
      {/* arms */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.2, 0.55, 0]} rotation={[0, 0, s * 0.28]}>
          <mesh position={[0, -0.12, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.055, 0.24, 12]} />
            {outfit.arms ?? outfit.top}
          </mesh>
          <mesh position={[0, -0.25, 0]} castShadow>
            <sphereGeometry args={[0.052, 14, 12]} />
            {mat(skin, 0.6)}
          </mesh>
        </group>
      ))}
      {/* neck + head */}
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.06, 10]} />
        {mat(skin, 0.6)}
      </mesh>
      <mesh position={[0, 0.79, 0]} castShadow>
        <sphereGeometry args={[0.2, 32, 24]} />
        {mat(skin, 0.6)}
      </mesh>
      {face && (
        <>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.07, 0.785, 0.178]} scale={[1, 1.35, 0.6]}>
          <sphereGeometry args={[0.026, 12, 10]} />
          {eyeGlow ? <meshBasicMaterial color={eyes} toneMapped={false} /> : mat(eyes, 0.2)}
        </mesh>
      ))}
      {/* anime eye highlights + a small mouth */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.07 + 0.01, 0.8, 0.19]}>
          <sphereGeometry args={[0.009, 8, 6]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
      <mesh position={[0, 0.725, 0.188]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.006, 0.03, 4, 8]} />
        {mat("#8a3b35", 0.6)}
      </mesh>
        </>
      )}
      {children}
    </group>
  );
}

/** Spiky hair: cones radiating from the head. */
function Spikes({ color, spikes }: { color: string; spikes: { a: number; e: number; len: number; r?: number }[] }) {
  return (
    <group position={[0, 0.79, 0]}>
      {spikes.map((s, i) => {
        // a = azimuth (0 = front), e = elevation from horizontal
        const dir = new THREE.Vector3(Math.sin(s.a) * Math.cos(s.e), Math.sin(s.e), Math.cos(s.a) * Math.cos(s.e));
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        const p = dir.clone().multiplyScalar(0.17 + s.len / 2);
        return (
          <mesh key={i} position={p} quaternion={q} castShadow>
            <coneGeometry args={[s.r ?? 0.07, s.len, 8]} />
            {mat(color, 0.5)}
          </mesh>
        );
      })}
    </group>
  );
}

/** A hair cap hugging the top and back of the head. */
function HairCap({ color, front = 0.55 }: { color: string; front?: number }) {
  return (
    <mesh position={[0, 0.8, -0.01]} rotation={[-front, 0, 0]} castShadow>
      <sphereGeometry args={[0.212, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
      {mat(color, 0.55)}
    </mesh>
  );
}

function Katana({ position, rotation, hilt = "#111", sheath = "#111", len = 0.62 }: { position: [number, number, number]; rotation: [number, number, number]; hilt?: string; sheath?: string; len?: number }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, -len / 2, 0]} castShadow>
        <boxGeometry args={[0.03, len, 0.02]} />
        {mat(sheath, 0.3)}
      </mesh>
      <mesh position={[0, 0.005, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 0.012, 12]} />
        {mat("#c9a44a", 0.3, { metalness: 0.8 })}
      </mesh>
      <mesh position={[0, 0.08, 0]} castShadow>
        <boxGeometry args={[0.028, 0.14, 0.024]} />
        {mat(hilt, 0.5)}
      </mesh>
    </group>
  );
}

/* ───────────────────────── the figures ───────────────────────── */

const gold = () => mat("#d8b04a", 0.25, { metalness: 0.9 });
const steel = () => mat("#c9ced4", 0.2, { metalness: 0.95 });

/** Open-fronted coat / haori body: a cylinder shell with a gap at the front. */
function OpenShell({ y, h, r0, r1, gap = 0.9, children }: { y: number; h: number; r0: number; r1: number; gap?: number; children: ReactNode }) {
  return (
    <mesh position={[0, y, 0]} castShadow>
      <cylinderGeometry args={[r0, r1, h, 32, 1, true, gap / 2, Math.PI * 2 - gap]} />
      {children}
    </mesh>
  );
}

/** Green-haired swordsman (post-timeskip): dark green coat, red sash, scarred left eye, three swords at the hip. */
function Zoro({ position, rotY }: { position: [number, number, number]; rotY: number }) {
  const coat = mat("#2e4a33", 0.6);
  const hair = "#46a35a";
  return (
    <Body position={position} rotY={rotY} outfit={{ top: coat, legs: mat("#1b1c20", 0.6), boots: mat("#121214", 0.4), arms: coat }}>
      <HairCap color={hair} front={0.42} />
      <Spikes
        color={hair}
        spikes={Array.from({ length: 14 }, (_, i) => ({ a: (i / 14) * Math.PI * 2 + 0.2, e: 0.55 + (i % 3) * 0.17, len: 0.055 + (i % 2) * 0.02, r: 0.05 }))}
      />
      {/* coat skirt, open at the front */}
      <OpenShell y={0.25} h={0.24} r0={0.17} r1={0.21} gap={0.7}>
        <meshStandardMaterial color="#2e4a33" roughness={0.6} side={THREE.DoubleSide} />
      </OpenShell>
      {/* open collar shows a dark undershirt */}
      <mesh position={[0, 0.5, 0.1]} scale={[0.07, 0.09, 0.02]}>
        <sphereGeometry args={[1, 12, 10]} />
        {mat("#1a1c1f", 0.6)}
      </mesh>
      {/* red sash with a knot */}
      <mesh position={[0, 0.33, 0]}>
        <cylinderGeometry args={[0.172, 0.172, 0.06, 28]} />
        {mat("#8f1c22", 0.6)}
      </mesh>
      <mesh position={[0.1, 0.3, 0.15]} rotation={[0, 0, 0.3]}>
        <boxGeometry args={[0.04, 0.09, 0.02]} />
        {mat("#8f1c22", 0.6)}
      </mesh>
      {/* left eye closed under a scar */}
      <mesh position={[-0.07, 0.785, 0.181]} scale={[0.03, 0.03, 0.012]}>
        <sphereGeometry args={[1, 12, 10]} />
        {mat(SKIN, 0.6)}
      </mesh>
      <mesh position={[-0.07, 0.785, 0.192]} rotation={[0, 0, 0.12]}>
        <boxGeometry args={[0.006, 0.1, 0.004]} />
        {mat("#7a3328", 0.6)}
      </mesh>
      <mesh position={[-0.07, 0.778, 0.193]}>
        <boxGeometry args={[0.03, 0.004, 0.003]} />
        {mat("#2a1d16", 0.6)}
      </mesh>
      {/* black bandana tied on the left arm, three gold earrings */}
      <mesh position={[-0.235, 0.5, 0]} rotation={[0, 0, -0.28]}>
        <cylinderGeometry args={[0.058, 0.058, 0.05, 12]} />
        {mat("#111214", 0.6)}
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[-0.2, 0.755 - i * 0.022, 0.03]}>
          <torusGeometry args={[0.009, 0.0025, 6, 12]} />
          {gold()}
        </mesh>
      ))}
      {/* three swords at the left hip: white, red, black */}
      <Katana position={[-0.19, 0.36, 0.08]} rotation={[0.35, 0, -1.05]} hilt="#f1efe9" sheath="#f1efe9" len={0.6} />
      <Katana position={[-0.2, 0.36, 0.0]} rotation={[0.25, 0, -1.12]} hilt="#9c1f24" sheath="#2b1a1a" len={0.6} />
      <Katana position={[-0.19, 0.36, -0.08]} rotation={[0.15, 0, -1.2]} hilt="#141414" sheath="#141414" len={0.6} />
    </Body>
  );
}

/** Saiyan fighter in an orange gi with a blue undershirt, charging a blue energy ball. */
function Goku({ position, rotY }: { position: [number, number, number]; rotY: number }) {
  const orange = mat("#f2861e", 0.55);
  const blue = mat("#1f4fa8", 0.55);
  const spikes = [
    { a: 0, e: 1.25, len: 0.22, r: 0.075 },
    { a: 0.75, e: 0.95, len: 0.25, r: 0.08 },
    { a: -0.75, e: 0.95, len: 0.25, r: 0.08 },
    { a: 1.5, e: 0.6, len: 0.22, r: 0.075 },
    { a: -1.5, e: 0.6, len: 0.22, r: 0.075 },
    { a: 2.2, e: 0.65, len: 0.24 },
    { a: -2.2, e: 0.65, len: 0.24 },
    { a: 2.8, e: 0.5, len: 0.26 },
    { a: -2.8, e: 0.5, len: 0.26 },
    { a: 3.14, e: 0.85, len: 0.26 },
    { a: 3.14, e: 0.2, len: 0.2 },
    // fringe over the forehead
    { a: 0.35, e: 0.35, len: 0.1, r: 0.045 },
    { a: -0.3, e: 0.4, len: 0.09, r: 0.045 },
    { a: 0.05, e: 0.28, len: 0.08, r: 0.04 },
  ];
  return (
    <Body position={position} rotY={rotY} outfit={{ top: orange, legs: orange, boots: blue, arms: mat(SKIN, 0.6) }}>
      <HairCap color="#121214" front={0.38} />
      <Spikes color="#121214" spikes={spikes} />
      {/* blue undershirt: collar and short sleeves */}
      <mesh position={[0, 0.575, 0.025]}>
        <cylinderGeometry args={[0.1, 0.125, 0.04, 20]} />
        {blue}
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.205, 0.53, 0]} rotation={[0, 0, s * 0.28]}>
          <cylinderGeometry args={[0.062, 0.062, 0.07, 14]} />
          {blue}
        </mesh>
      ))}
      {/* gi crossover and the white chest emblem */}
      <mesh position={[0.03, 0.46, 0.1]} rotation={[0, 0, -0.6]}>
        <boxGeometry args={[0.018, 0.2, 0.004]} />
        {mat("#c96a12", 0.6)}
      </mesh>
      <mesh position={[-0.085, 0.49, 0.101]}>
        <circleGeometry args={[0.035, 20]} />
        {mat("#f6f3ee", 0.5)}
      </mesh>
      <mesh position={[-0.085, 0.49, 0.102]}>
        <boxGeometry args={[0.03, 0.006, 0.001]} />
        {mat("#111", 0.5)}
      </mesh>
      {/* belt with a knot, wristbands, boot trim */}
      <mesh position={[0, 0.32, 0]}>
        <cylinderGeometry args={[0.172, 0.172, 0.05, 24]} />
        {blue}
      </mesh>
      <mesh position={[0.06, 0.29, 0.16]} rotation={[0, 0, 0.4]}>
        <boxGeometry args={[0.03, 0.07, 0.015]} />
        {blue}
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.258, 0.34, 0]} rotation={[0, 0, s * 0.28]}>
          <cylinderGeometry args={[0.058, 0.058, 0.06, 12]} />
          {blue}
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.08, 0.115, 0.02]}>
          <boxGeometry args={[0.125, 0.012, 0.172]} />
          {mat("#c62b2b", 0.5)}
        </mesh>
      ))}
      {/* energy ball */}
      <mesh position={[0.32, 0.36, 0.12]}>
        <sphereGeometry args={[0.075, 20, 16]} />
        <meshBasicMaterial color={[0.6, 1.4, 2.6]} toneMapped={false} />
      </mesh>
      <Glow color="#5cc8ff" scale={0.5} opacity={0.5} position={[0.32, 0.36, 0.12]} />
    </Body>
  );
}

/** Demon slayer: black uniform under an open green-and-black checked haori, sun earrings, and the wooden box on his back. */
function Tanjiro({ position, rotY }: { position: [number, number, number]; rotY: number }) {
  const check = useCanvasTexture(128, 128, (g, w, h) => {
    const n = 4;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        g.fillStyle = (x + y) % 2 ? "#121212" : "#2c8a64";
        g.fillRect((x * w) / n, (y * h) / n, w / n, h / n);
      }
  }, [], [3, 2]);
  const haori = <meshStandardMaterial map={check} roughness={0.7} side={THREE.DoubleSide} />;
  const uniform = mat("#17181c", 0.6);
  const wood = mat("#b27a45", 0.7);
  const woodDark = mat("#7b4e2a", 0.7);
  return (
    <Body position={position} rotY={rotY} outfit={{ top: uniform, legs: uniform, boots: mat("#ece6da", 0.6), arms: haori }} eyes="#8a2420">
      <HairCap color="#4a1715" front={0.5} />
      <Spikes
        color="#5e1d1a"
        spikes={Array.from({ length: 11 }, (_, i) => ({ a: (i / 11) * Math.PI * 2, e: 0.3 + (i % 3) * 0.22, len: 0.11 + (i % 2) * 0.03, r: 0.06 }))}
      />
      {/* forehead scar */}
      <mesh position={[-0.05, 0.875, 0.165]} rotation={[-0.5, 0, 0.3]} scale={[0.03, 0.018, 0.008]}>
        <sphereGeometry args={[1, 10, 8]} />
        {mat("#8f3a2c", 0.6)}
      </mesh>
      {/* open haori over the torso and hips */}
      <OpenShell y={0.4} h={0.36} r0={0.175} r1={0.205} gap={0.75}>
        {haori}
      </OpenShell>
      {/* white belt */}
      <mesh position={[0, 0.33, 0]}>
        <cylinderGeometry args={[0.168, 0.168, 0.045, 24]} />
        {mat("#efebe3", 0.6)}
      </mesh>
      {/* hanafuda earrings: white tiles with a red sun */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.2, 0.72, 0.02]}>
          <mesh>
            <boxGeometry args={[0.012, 0.065, 0.032]} />
            {mat("#f4f1ea", 0.4)}
          </mesh>
          <mesh position={[s * 0.007, 0.006, 0]} rotation={[0, (s * Math.PI) / 2, 0]}>
            <circleGeometry args={[0.011, 16]} />
            {mat("#c2262a", 0.4)}
          </mesh>
        </group>
      ))}
      {/* the wooden box on his back, with its straps */}
      <group position={[0, 0.5, -0.2]}>
        <mesh castShadow>
          <boxGeometry args={[0.27, 0.36, 0.15]} />
          {wood}
        </mesh>
        {/* frame edges and slats */}
        {[-1, 1].map((sx) => (
          <mesh key={sx} position={[sx * 0.135, 0, 0.002]}>
            <boxGeometry args={[0.018, 0.37, 0.155]} />
            {woodDark}
          </mesh>
        ))}
        {[-0.09, 0.03, 0.15].map((y) => (
          <mesh key={y} position={[0, y, -0.077]}>
            <boxGeometry args={[0.27, 0.012, 0.004]} />
            {woodDark}
          </mesh>
        ))}
        {/* little roof on top */}
        <mesh position={[0, 0.195, 0]}>
          <boxGeometry args={[0.3, 0.03, 0.18]} />
          {woodDark}
        </mesh>
        {/* shoulder straps */}
        {[-1, 1].map((sx) => (
          <mesh key={sx} position={[sx * 0.08, 0.02, 0.16]} rotation={[0.08, 0, 0]}>
            <boxGeometry args={[0.025, 0.3, 0.01]} />
            {mat("#3a2a1c", 0.7)}
          </mesh>
        ))}
      </group>
      <Katana position={[0.17, 0.38, -0.02]} rotation={[0.2, 0, 1.0]} hilt="#151515" sheath="#151515" />
    </Body>
  );
}

/** Survey Corps captain with ODM gear: undercut, white cravat, brown jacket, harness straps, gas tanks, blade boxes and twin blades. */
function Levi({ position, rotY }: { position: [number, number, number]; rotY: number }) {
  const jacket = mat("#76573a", 0.65);
  const strap = mat("#2a221c", 0.6);
  return (
    <Body position={position} rotY={rotY} outfit={{ top: mat("#eeece6", 0.6), legs: mat("#eceae4", 0.6), boots: mat("#121214", 0.35), arms: jacket }} eyes="#3f4a55">
      {/* undercut with a centre-parted fringe */}
      <HairCap color="#111216" front={0.5} />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.06, 0.88, 0.14]} rotation={[0.4, 0, s * -0.5]} scale={[0.075, 0.03, 0.06]}>
          <sphereGeometry args={[1, 14, 10]} />
          {mat("#111216", 0.5)}
        </mesh>
      ))}
      {/* short brown jacket over a white shirt */}
      <OpenShell y={0.47} h={0.22} r0={0.172} r1={0.176} gap={0.9}>
        <meshStandardMaterial color="#76573a" roughness={0.65} side={THREE.DoubleSide} />
      </OpenShell>
      {/* white cravat */}
      <mesh position={[0, 0.555, 0.105]} scale={[0.045, 0.05, 0.025]}>
        <sphereGeometry args={[1, 12, 10]} />
        {mat("#fbfaf6", 0.5)}
      </mesh>
      {/* Wings of Freedom on the back */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.022, 0.5, -0.178]} rotation={[0, Math.PI, s * 0.3]}>
          <circleGeometry args={[0.03, 3]} />
          {mat(s < 0 ? "#f4f4f0" : "#2a4f9a", 0.5)}
        </mesh>
      ))}
      {/* tall boots and harness straps */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.08, 0.13, 0]}>
          <cylinderGeometry args={[0.071, 0.074, 0.15, 14]} />
          {mat("#121214", 0.35)}
        </mesh>
      ))}
      {[0.27, 0.21].map((y) =>
        [-1, 1].map((s) => (
          <mesh key={`${y}${s}`} position={[s * 0.08, y, 0]}>
            <torusGeometry args={[0.068, 0.006, 6, 18]} />
            {strap}
          </mesh>
        )),
      )}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.055, 0.44, 0.102]} rotation={[0, 0, s * 0.18]}>
          <boxGeometry args={[0.014, 0.24, 0.004]} />
          {strap}
        </mesh>
      ))}
      <mesh position={[0, 0.33, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.03, 24]} />
        {strap}
      </mesh>
      {/* ODM gear: gas tanks and blade boxes at the hips, the engine at the small of the back */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.215, 0.3, -0.02]}>
          <mesh position={[0, 0.03, -0.06]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <capsuleGeometry args={[0.032, 0.18, 6, 14]} />
            {steel()}
          </mesh>
          <mesh position={[0, -0.05, 0.0]} castShadow>
            <boxGeometry args={[0.05, 0.08, 0.24]} />
            {mat("#3a3d42", 0.4, { metalness: 0.6 })}
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.33, -0.165]} castShadow>
        <boxGeometry args={[0.15, 0.08, 0.06]} />
        {steel()}
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.05, 0.33, -0.2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.02, 16]} />
          {mat("#5a5e64", 0.35, { metalness: 0.8 })}
        </mesh>
      ))}
      {/* blades held in a reverse grip, running back along the forearms */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.27, 0.31, 0.02]} rotation={[0.35, 0, 0]}>
          <mesh>
            <boxGeometry args={[0.03, 0.05, 0.05]} />
            {mat("#2a2c30", 0.4, { metalness: 0.5 })}
          </mesh>
          <mesh position={[0, 0.0, -0.2]}>
            <boxGeometry args={[0.006, 0.035, 0.36]} />
            {steel()}
          </mesh>
        </group>
      ))}
    </Body>
  );
}

/** Merc with a mouth: red suit with black flanks, masked white eyes, harness, and two katanas crossed on his back. */
function Deadpool({ position, rotY }: { position: [number, number, number]; rotY: number }) {
  const red = mat("#9a0f1a", 0.45);
  const black = mat("#141416", 0.5);
  return (
    <Body position={position} rotY={rotY} outfit={{ top: red, legs: red, boots: black, arms: red, skin: "#9a0f1a" }} face={false}>
      {/* black side panels on the torso */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.15, 0.44, 0]} scale={[0.03, 0.13, 0.09]}>
          <sphereGeometry args={[1, 12, 10]} />
          {black}
        </mesh>
      ))}
      {/* mask: black eye patches with white lenses */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.072, 0.8, 0.165]} rotation={[0, s * 0.35, s * -0.35]}>
          <mesh scale={[0.06, 0.055, 0.035]}>
            <sphereGeometry args={[1, 18, 14]} />
            {black}
          </mesh>
          <mesh position={[0, 0.002, 0.028]} scale={[0.028, 0.02, 0.01]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color="#f4f4f0" roughness={0.3} />
          </mesh>
        </group>
      ))}
      {/* X harness across the chest, belt with round buckle and pouches */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 0.45, 0.102]} rotation={[0, 0, s * 0.62]}>
          <boxGeometry args={[0.018, 0.3, 0.005]} />
          {black}
        </mesh>
      ))}
      <mesh position={[0, 0.32, 0]}>
        <cylinderGeometry args={[0.172, 0.172, 0.045, 24]} />
        {black}
      </mesh>
      <mesh position={[0, 0.32, 0.172]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 0.012, 20]} />
        {gold()}
      </mesh>
      <mesh position={[0, 0.32, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.006, 20]} />
        {red}
      </mesh>
      {[-1, 1].map((s) => (
        <RoundedBox key={s} args={[0.05, 0.05, 0.035]} radius={0.01} position={[s * 0.12, 0.3, 0.14]}>
          {black}
        </RoundedBox>
      ))}
      {/* two katanas crossed on his back; hilts rise beside the head */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.05, 0.5, -0.14]} rotation={[-0.1, 0, s * -0.68]}>
          {/* scabbard */}
          <mesh position={[0, -0.04, 0]} castShadow>
            <boxGeometry args={[0.03, 0.46, 0.02]} />
            {black}
          </mesh>
          <mesh position={[0, -0.27, 0]}>
            <boxGeometry args={[0.032, 0.03, 0.022]} />
            {mat("#3a3a3e", 0.4, { metalness: 0.6 })}
          </mesh>
          {/* guard, wrapped hilt and pommel */}
          <mesh position={[0, 0.195, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.01, 16]} />
            {gold()}
          </mesh>
          <mesh position={[0, 0.29, 0]} castShadow>
            <boxGeometry args={[0.026, 0.18, 0.024]} />
            {mat("#202022", 0.6)}
          </mesh>
          {[0.23, 0.26, 0.29, 0.32, 0.35].map((y) => (
            <mesh key={y} position={[0, y, 0.0125]} rotation={[0, 0, 0.6]}>
              <boxGeometry args={[0.02, 0.004, 0.001]} />
              {mat("#8f1c22", 0.6)}
            </mesh>
          ))}
          <mesh position={[0, 0.385, 0]}>
            <boxGeometry args={[0.03, 0.014, 0.028]} />
            {gold()}
          </mesh>
        </group>
      ))}
    </Body>
  );
}
