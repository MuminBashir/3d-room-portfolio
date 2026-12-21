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
  { id: "jinwoo", name: "Sung Jinwoo", tier: 1, x: 0.17, rotY: -0.2 },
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
        const Fig = { zoro: Zoro, tanjiro: Tanjiro, goku: Goku, jinwoo: Jinwoo, deadpool: Deadpool }[f.id];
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

/** Green-haired swordsman: white shirt, green sash, three swords. */
function Zoro({ position, rotY }: { position: [number, number, number]; rotY: number }) {
  return (
    <Body
      position={position}
      rotY={rotY}
      outfit={{ top: mat("#f4f3ef", 0.6), legs: mat("#1d1e22", 0.6), boots: mat("#141416", 0.4), arms: mat(SKIN, 0.6) }}
    >
      <HairCap color="#3f9a4a" front={0.45} />
      <Spikes
        color="#3f9a4a"
        spikes={[0, 0.6, -0.6, 1.2, -1.2, 2.2, -2.2, 3.14].map((a, i) => ({ a, e: 0.75 + (i % 2) * 0.2, len: 0.07, r: 0.06 }))}
      />
      {/* sash */}
      <mesh position={[0, 0.33, 0]}>
        <cylinderGeometry args={[0.172, 0.172, 0.08, 24]} />
        {mat("#2f6b3b", 0.7)}
      </mesh>
      {/* black bandana on the left arm */}
      <mesh position={[-0.235, 0.5, 0]} rotation={[0, 0, -0.28]}>
        <cylinderGeometry args={[0.058, 0.058, 0.05, 12]} />
        {mat("#101012", 0.6)}
      </mesh>
      {/* three earrings */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[-0.2, 0.75 - i * 0.025, 0.02]}>
          <sphereGeometry args={[0.01, 8, 8]} />
          {mat("#e1b84a", 0.2, { metalness: 1 })}
        </mesh>
      ))}
      {/* three swords on the hip, one held in the mouth */}
      <Katana position={[-0.2, 0.36, 0.06]} rotation={[0.3, 0, -0.9]} hilt="#f1efe9" sheath="#f1efe9" />
      <Katana position={[-0.21, 0.36, 0.0]} rotation={[0.25, 0, -1.0]} hilt="#1a1a1a" sheath="#1a1a1a" />
      <Katana position={[-0.2, 0.36, -0.06]} rotation={[0.2, 0, -1.1]} hilt="#8b1f24" sheath="#8b1f24" />
      <group position={[0.02, 0.73, 0.2]} rotation={[0, 0.2, Math.PI / 2]}>
        <mesh position={[0, -0.22, 0]}>
          <boxGeometry args={[0.025, 0.42, 0.008]} />
          {mat("#d7dde3", 0.15, { metalness: 1 })}
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[0.026, 0.1, 0.02]} />
          {mat("#f1efe9", 0.5)}
        </mesh>
      </group>
    </Body>
  );
}

/** Spiky-haired fighter in an orange gi, charging a blue energy ball. */
function Goku({ position, rotY }: { position: [number, number, number]; rotY: number }) {
  const spikes = [
    { a: 0, e: 1.2, len: 0.2 },
    { a: 0.7, e: 0.9, len: 0.22 },
    { a: -0.7, e: 0.9, len: 0.22 },
    { a: 1.5, e: 0.55, len: 0.2 },
    { a: -1.5, e: 0.55, len: 0.2 },
    { a: 2.3, e: 0.6, len: 0.22 },
    { a: -2.3, e: 0.6, len: 0.22 },
    { a: 3.14, e: 0.7, len: 0.24 },
    { a: 3.14, e: 0.25, len: 0.2 },
    { a: 2.6, e: 0.15, len: 0.16 },
    { a: -2.6, e: 0.15, len: 0.16 },
    { a: 0.25, e: 0.25, len: 0.11, r: 0.05 },
    { a: -0.3, e: 0.3, len: 0.1, r: 0.05 },
  ];
  return (
    <Body
      position={position}
      rotY={rotY}
      outfit={{ top: mat("#f28a24", 0.6), legs: mat("#f28a24", 0.6), boots: mat("#1f4fa8", 0.45), arms: mat(SKIN, 0.6) }}
    >
      <HairCap color="#141416" front={0.4} />
      <Spikes color="#141416" spikes={spikes} />
      {/* blue undershirt collar, belt and wristbands */}
      <mesh position={[0, 0.57, 0.02]}>
        <cylinderGeometry args={[0.1, 0.12, 0.04, 16]} />
        {mat("#1f4fa8", 0.6)}
      </mesh>
      <mesh position={[0, 0.32, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.05, 24]} />
        {mat("#1f4fa8", 0.6)}
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.255, 0.35, 0]} rotation={[0, 0, s * 0.28]}>
          <cylinderGeometry args={[0.057, 0.057, 0.06, 12]} />
          {mat("#1f4fa8", 0.6)}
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

/** Demon-slayer swordsman: checkered green-and-black haori, dark red hair, earrings. */
function Tanjiro({ position, rotY }: { position: [number, number, number]; rotY: number }) {
  const check = useCanvasTexture(64, 64, (g, w, h) => {
    const n = 4;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        g.fillStyle = (x + y) % 2 ? "#141414" : "#2f8f6a";
        g.fillRect((x * w) / n, (y * h) / n, w / n, h / n);
      }
  }, [], [2, 2]);
  const haori = <meshStandardMaterial map={check} roughness={0.7} />;
  return (
    <Body position={position} rotY={rotY} outfit={{ top: haori, legs: mat("#17181c", 0.7), boots: mat("#e9e4da", 0.6), arms: haori }} eyes="#7a1f1f">
      <HairCap color="#4a1a18" front={0.5} />
      <Spikes
        color="#5c1f1c"
        spikes={[0.3, -0.3, 0.9, -0.9, 1.6, -1.6, 2.3, -2.3, 3.14].map((a, i) => ({ a, e: 0.35 + (i % 3) * 0.25, len: 0.12, r: 0.06 }))}
      />
      {/* haori hem flaring over the hips */}
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.17, 0.2, 0.14, 24, 1, true]} />
        <meshStandardMaterial map={check} roughness={0.7} side={THREE.DoubleSide} />
      </mesh>
      {/* hanafuda earrings */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.2, 0.72, 0.02]}>
          <boxGeometry args={[0.012, 0.06, 0.03]} />
          {mat("#f4f1ea", 0.4)}
        </mesh>
      ))}
      <Katana position={[0.17, 0.38, -0.02]} rotation={[0.2, 0, 1.0]} hilt="#151515" sheath="#151515" />
    </Body>
  );
}

/** Shadow monarch: black long coat, dark hair, glowing purple eyes and dagger. */
function Jinwoo({ position, rotY }: { position: [number, number, number]; rotY: number }) {
  return (
    <Body
      position={position}
      rotY={rotY}
      outfit={{ top: mat("#16171b", 0.5), legs: mat("#101114", 0.6), boots: mat("#0b0b0d", 0.35), arms: mat("#16171b", 0.5) }}
      eyes="#b06bff"
      eyeGlow
    >
      <HairCap color="#0e0f12" front={0.62} />
      <Spikes
        color="#0e0f12"
        spikes={[
          { a: 0.15, e: 0.6, len: 0.09, r: 0.06 },
          { a: -0.2, e: 0.62, len: 0.09, r: 0.06 },
          { a: 0.75, e: 0.35, len: 0.08, r: 0.06 },
          { a: -0.8, e: 0.35, len: 0.08, r: 0.06 },
          { a: 2.6, e: 0.2, len: 0.1 },
          { a: -2.6, e: 0.2, len: 0.1 },
          { a: 3.14, e: 0.1, len: 0.11 },
        ]}
      />
      {/* long coat skirt */}
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.17, 0.22, 0.24, 24, 1, true]} />
        <meshStandardMaterial color="#16171b" roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      {/* collar */}
      <mesh position={[0, 0.58, 0]}>
        <cylinderGeometry args={[0.11, 0.14, 0.06, 16, 1, true]} />
        <meshStandardMaterial color="#202228" roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      {/* dagger */}
      <group position={[0.28, 0.3, 0.06]} rotation={[0.3, 0, -0.35]}>
        <mesh position={[0, -0.1, 0]}>
          <boxGeometry args={[0.03, 0.18, 0.008]} />
          <meshBasicMaterial color={[0.9, 0.5, 1.8]} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[0.024, 0.07, 0.02]} />
          {mat("#111", 0.5)}
        </mesh>
      </group>
      <Glow color="#8a4dff" scale={0.9} opacity={0.35} position={[0, 0.45, -0.15]} />
    </Body>
  );
}

/** Merc with a mouth: red suit with black flanks, mask with big white eyes, two katanas on his back. */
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
      {/* belt with round buckle and pouches */}
      <mesh position={[0, 0.32, 0]}>
        <cylinderGeometry args={[0.172, 0.172, 0.045, 24]} />
        {black}
      </mesh>
      <mesh position={[0, 0.32, 0.172]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 0.012, 20]} />
        <meshStandardMaterial color="#c9a44a" roughness={0.3} metalness={0.8} />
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
      {/* two katanas crossed on his back, hilts over the shoulders */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.06, 0.48, -0.12]} rotation={[0, 0, s * 0.5]}>
          <mesh position={[0, -0.05, 0]}>
            <boxGeometry args={[0.025, 0.42, 0.018]} />
            {black}
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <boxGeometry args={[0.022, 0.12, 0.02]} />
            <meshStandardMaterial color="#2a2a2a" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.008, 12]} />
            <meshStandardMaterial color="#c9a44a" roughness={0.3} metalness={0.8} />
          </mesh>
        </group>
      ))}
    </Body>
  );
}
