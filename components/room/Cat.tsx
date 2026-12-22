"use client";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import { useFrame } from "@react-three/fiber";
import { damp, setCursor } from "../scenes/common";
import { useCanvasTexture } from "./textures";

/*
 * An orange tabby with a daily routine it loops through, one stop after another:
 * a nap in its own bed → a play then a nap on the big bed → a nap under the
 * coffee table → grooming and playing on the desk beside the phone → home.
 * Clicking it skips to its next activity. Coordinates are furniture space;
 * the cat faces +z locally.
 */

type WP = { x: number; y: number; z: number; jump?: boolean }; // jump: this point is reached with a leap
type Act = "sleep" | "play" | "groom" | "sit" | "swat";
type Spot = { path: WP[]; yaw: number };

const HUB: WP = { x: -0.6, y: 0, z: 0.6 }; // open floor every trip passes through
const SPOTS: Record<string, Spot> = {
  crib: { path: [HUB, { x: -1.0, y: 0, z: 2.0 }, { x: -1.15, y: 0.1, z: 2.6, jump: true }], yaw: 0.6 },
  bed: {
    path: [HUB, { x: -1.0, y: 0, z: 1.6 }, { x: -1.5, y: 0, z: 2.0 }, { x: -2.05, y: 0.65, z: 2.0, jump: true }, { x: -2.6, y: 0.62, z: 2.15 }],
    yaw: -0.9,
  },
  // under the coffee table, near its front corner so it peeks out
  table: { path: [HUB, { x: 0.6, y: 0, z: 0.5 }, { x: 1.3, y: 0, z: -0.12 }], yaw: 2.2 },
  // in front of the dustbin by the left wall, facing it
  bin: { path: [HUB, { x: -2.4, y: 0, z: 0.15 }, { x: -3.3, y: 0, z: -0.2 }], yaw: -Math.PI / 2 },
  desk: { path: [HUB, { x: -1.6, y: 0, z: -1.6 }, { x: -1.95, y: 0, z: -2.5 }, { x: -1.93, y: 0.805, z: -3.1, jump: true }], yaw: 0.45 },
};

type Stop = { spot: keyof typeof SPOTS; acts: [Act, number][] };
/** A detour the cat sometimes takes between stops while the dustbin is standing: swat it over, then admire the mess. */
const BIN_VISIT: Stop = { spot: "bin", acts: [["swat", 1.6], ["sit", 4]] };
const BIN_CHANCE = 0.4;

const ROUTINE: Stop[] = [
  { spot: "crib", acts: [["sleep", 40]] },
  { spot: "bed", acts: [["play", 10], ["sleep", 35]] },
  { spot: "table", acts: [["sleep", 30]] },
  { spot: "desk", acts: [["groom", 8], ["play", 10], ["sit", 6]] },
];

/** Points to walk from one spot to another, via the hub. */
function route(from: Spot, to: Spot): WP[] {
  const back = [...from.path].reverse().map((p, i, arr) => ({ ...p, jump: arr[i - 1]?.jump }));
  return [...back, ...to.path.slice(1)];
}

const SPEED = 0.34; // m/s
const JUMP_T = 0.6; // s

type Phase = "act" | "wake" | "walk" | "settle";

const lerp = THREE.MathUtils.lerp;
const angleLerp = (a: number, b: number, t: number) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};
const vary = (sec: number) => sec * (0.75 + Math.random() * 0.5);

export default function Cat() {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const eyesOpen = useRef<THREE.Group>(null);
  const eyesShut = useRef<THREE.Group>(null);
  const legs = useRef<(THREE.Group | null)[]>([]);
  const tail = useRef<(THREE.Group | null)[]>([]);
  const ear = useRef<THREE.Group>(null);

  // behaviour state (kept in a ref; mutated every frame)
  const st = useRef({
    phase: "act" as Phase,
    step: 0, // index into ROUTINE
    cur: ROUTINE[0] as Stop, // where it is now (a routine stop or the bin detour)
    act: 0, // index into that stop's acts
    timer: 25, // the first nap is short so you see it move fairly soon
    path: [] as WP[],
    seg: 0,
    segT: 0,
    pos: new THREE.Vector3(-1.15, 0.1, 2.6),
    yaw: 0.6,
    stand: 0, // 0 curled asleep … 1 standing
    sit: 0, // 0 … 1 sitting up
    play: 0, // 0 … 1 playful crouch + paw batting
    groom: 0, // 0 … 1 licking a paw
    gait: 0, // walk-cycle phase
    moving: 0, // 0 … 1, blends leg swing in and out
    hop: 0, // body pitch during a jump
    t: 0,
  });

  const fur = useCanvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = "#d9893f";
    g.fillRect(0, 0, w, h);
    // tabby bands (along v, which runs nose-to-tail on the rotated sphere)
    for (let i = 1; i < 13; i++) {
      const y = (i / 14) * h + 6; // none at the very ends, where the sphere pinches
      g.fillStyle = "rgba(150,78,26,0.55)";
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + i) * 4);
      g.lineTo(w, y + 7);
      for (let x = w; x >= 0; x -= 16) g.lineTo(x, y + 7 + Math.sin(x * 0.06 + i * 2) * 3);
      g.fill();
    }
    // soft fur noise
    for (let i = 0; i < 3000; i++) {
      g.fillStyle = Math.random() > 0.5 ? "rgba(255,220,170,0.08)" : "rgba(90,45,15,0.08)";
      g.fillRect(Math.random() * w, Math.random() * h, 2, 3);
    }
  });
  const furMat = useMemo(() => new THREE.MeshStandardMaterial({ map: fur, roughness: 0.9 }), [fur]);
  const plainFur = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d48541", roughness: 0.9 }), []);
  const white = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f4eee6", roughness: 0.95 }), []);
  const pink = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e89a9a", roughness: 0.6 }), []);
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3a2416", roughness: 0.8 }), []);

  /** Current activity finished: the next one here, or set off for the next stop. */
  const nextActivity = () => {
    const s = st.current;
    const cur = s.cur;
    const done = cur.acts[s.act][0];
    if (done === "swat" && useStore.getState().binUp) useStore.getState().set({ binUp: false }); // over it goes
    if (s.act + 1 < cur.acts.length) {
      s.act++;
      s.timer = vary(cur.acts[s.act][1]);
      return;
    }
    // pick the next stop: now and then a detour to knock the bin over, if it's standing
    let next: Stop;
    if (cur !== BIN_VISIT && useStore.getState().binUp && Math.random() < BIN_CHANCE) next = BIN_VISIT;
    else {
      s.step = (s.step + 1) % ROUTINE.length;
      next = ROUTINE[s.step];
    }
    s.path = route(SPOTS[cur.spot], SPOTS[next.spot]);
    s.cur = next;
    s.act = 0;
    s.seg = 0;
    s.segT = 0;
    s.phase = "wake";
    s.timer = done === "sleep" ? 1.4 : 0.3;
  };

  // own clock (not useAnim's 50 ms cap) so the cat keeps real-time pace on slow devices
  useFrame((_, delta) => {
    const s = st.current;
    const reduced = useStore.getState().reducedMotion;
    const dt = Math.min(delta, 0.12);
    const d = reduced ? 0 : dt;
    s.t += dt;
    const step = s.cur;
    const act: Act = step.acts[s.act][0];

    // ── behaviour ──
    switch (s.phase) {
      case "act":
        if (!reduced) s.timer -= dt; // with reduced motion it just stays put
        if (s.timer <= 0) nextActivity();
        break;
      case "wake":
        s.timer -= dt;
        if (s.timer <= 0) s.phase = "walk";
        break;
      case "walk": {
        const a = s.path[s.seg];
        const b = s.path[s.seg + 1];
        if (!b) {
          s.phase = "settle";
          s.timer = 1.2;
          break;
        }
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        const t0 = Math.min(1, s.segT);
        if (b.jump) {
          s.segT += dt / JUMP_T;
          s.hop = Math.sin(t0 * Math.PI) * (b.y > a.y ? -0.5 : 0.4);
        } else {
          s.segT += (dt * SPEED) / Math.max(len, 0.001);
          s.gait += dt * SPEED * 26;
          s.hop = 0;
        }
        const t = Math.min(1, s.segT);
        const arc = b.jump ? Math.sin(t * Math.PI) * (0.12 + Math.abs(b.y - a.y) * 0.35) : 0;
        s.pos.set(lerp(a.x, b.x, t), lerp(a.y, b.y, t) + arc, lerp(a.z, b.z, t));
        if (len > 0.02) s.yaw = angleLerp(s.yaw, Math.atan2(b.x - a.x, b.z - a.z), damp(b.jump ? 20 : 7, dt));
        if (s.segT >= 1) {
          s.seg++;
          s.segT = 0;
        }
        break;
      }
      case "settle":
        s.timer -= dt;
        s.yaw = angleLerp(s.yaw, SPOTS[step.spot].yaw, damp(4, dt));
        if (s.timer <= 0) {
          s.phase = "act";
          s.timer = vary(step.acts[0][1]);
        }
        break;
    }

    const acting = s.phase === "act" || s.phase === "settle";
    const spinning = false;

    // ── pose targets ──
    const walking = (s.phase === "walk" && !s.path[s.seg + 1]?.jump) || spinning;
    const asleep = acting && act === "sleep";
    s.stand = lerp(s.stand, asleep ? 0 : 1, damp(asleep ? 1.8 : 3, dt));
    s.sit = lerp(s.sit, acting && (act === "sit" || act === "groom") ? 1 : acting && (act === "play" || act === "swat") ? 0.45 : 0, damp(3, dt));
    s.play = lerp(s.play, acting && (act === "play" || act === "swat") && !spinning ? 1 : 0, damp(5, dt));
    s.groom = lerp(s.groom, acting && act === "groom" ? 1 : 0, damp(4, dt));
    s.moving = lerp(s.moving, walking ? 1 : 0, damp(8, dt));
    const p = s.stand;
    const q = s.sit;

    if (root.current) {
      root.current.position.copy(s.pos);
      root.current.rotation.y = s.yaw;
    }
    if (body.current) {
      const breathe = p < 0.5 && d > 0 ? Math.sin(s.t * 2.1) * 0.02 : 0;
      body.current.position.y = lerp(0.075, 0.17, p) - q * 0.035;
      body.current.position.z = -q * 0.03;
      body.current.rotation.x = -q * 0.5 + (s.phase === "walk" ? s.hop : 0) + s.play * 0.12; // play: front end down, rump up
      body.current.scale.set(1 + breathe * 0.4 + (1 - p) * 0.12, 1 + breathe, lerp(0.8, 1, p));
      // a little stretch as it wakes up
      if (s.phase === "wake") body.current.rotation.x += Math.sin(Math.min(1, (1.4 - s.timer) / 1.4) * Math.PI) * 0.25;
    }

    // legs: 0,1 front (L,R) · 2,3 hind (L,R)
    legs.current.forEach((g, i) => {
      if (!g) return;
      const front = i < 2;
      const phase = s.gait + (i === 0 || i === 3 ? 0 : Math.PI); // diagonal pairs
      const swing = Math.sin(phase) * 0.55 * s.moving;
      let rx = swing;
      let sy = lerp(0.3, 1, p);
      if (front) rx += q * 0.5; // stay vertical while the body tilts up
      else {
        rx += -q * 0.9;
        sy *= 1 - q * 0.45;
      }
      if (p < 0.6) rx += (front ? -1 : 1) * (1 - p) * 1.2; // tucked when curled up
      if (i === 0) {
        // left paw: bats at nothing while playing, comes up to the mouth while grooming
        rx = lerp(rx, -1.1 + Math.sin(s.t * 9) * 0.55, s.play * 0.9);
        rx = lerp(rx, -1.9 + Math.sin(s.t * 5) * 0.12, s.groom);
      }
      g.rotation.x = rx;
      g.scale.y = sy;
    });

    if (head.current) {
      const look = q > 0.5 && s.groom < 0.5 ? Math.sin(s.t * 0.6) * 0.6 : 0;
      const lick = s.groom * (0.45 + Math.sin(s.t * 5) * 0.08);
      head.current.rotation.y = lerp(0.95, look + s.groom * 0.35 + s.play * Math.sin(s.t * 3) * 0.3, p);
      head.current.rotation.x = lerp(0.35, q * -0.35 + lick + (walking ? Math.sin(s.gait * 2) * 0.03 : 0), p);
      head.current.position.y = lerp(-0.02, 0.09, p);
      head.current.position.z = lerp(0.17, 0.2, p);
      head.current.position.x = lerp(0.05, 0, p);
    }
    if (eyesOpen.current) eyesOpen.current.visible = p > 0.45 && s.groom < 0.6;
    if (eyesShut.current) eyesShut.current.visible = !(p > 0.45 && s.groom < 0.6);

    // sleepy ear twitch
    if (ear.current) {
      const ph = s.t % 7;
      ear.current.rotation.z = p < 0.5 && ph > 6.6 && d > 0 ? Math.sin((ph - 6.6) * 40) * 0.25 : 0;
    }

    // tail: up and swishing when awake, wrapped round the body asleep, curled forward when sitting, lashing at play
    tail.current.forEach((g, i) => {
      if (!g) return;
      const swish = Math.sin(s.t * (2.2 + s.play * 4) - i * 0.6) * (0.12 + s.play * 0.25) * p * (d > 0 ? 1 : 0);
      const awakeX = i === 0 ? 0.95 : i < 4 ? 0.08 : -0.32; // up, then a question-mark curl at the tip
      const sleepY = 0.42;
      const sitY = 0.32;
      g.rotation.x = lerp(lerp(-0.1, awakeX, p), -0.25 + (i === 0 ? -0.2 : 0), q);
      g.rotation.y = lerp(lerp(sleepY, swish, p), sitY, q) + (q > 0.3 ? swish * s.play : 0);
    });
  });

  // bodies are spheres turned so their poles run nose-to-tail (so the stripes ring the body)
  const ROT: [number, number, number] = [Math.PI / 2, 0, 0];

  return (
    <group
      ref={root}
      onClick={(e) => {
        e.stopPropagation();
        if (st.current.phase === "act") nextActivity();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setCursor(true);
      }}
      onPointerOut={() => setCursor(false)}
    >
      <group ref={body}>
        <mesh material={furMat} rotation={ROT} scale={[0.075, 0.18, 0.08]} castShadow receiveShadow>
          <sphereGeometry args={[1, 32, 24]} />
        </mesh>
        {/* haunches */}
        {[-1, 1].map((s) => (
          <mesh key={s} material={furMat} position={[s * 0.035, -0.005, -0.1]} rotation={ROT} scale={[0.05, 0.075, 0.065]} castShadow>
            <sphereGeometry args={[1, 20, 16]} />
          </mesh>
        ))}
        {/* white chest */}
        <mesh material={white} position={[0, -0.02, 0.12]} scale={[0.05, 0.06, 0.05]}>
          <sphereGeometry args={[1, 16, 12]} />
        </mesh>
        <mesh material={furMat} position={[0, 0.04, 0.15]} scale={[0.05, 0.055, 0.05]}>
          <sphereGeometry args={[1, 16, 12]} />
        </mesh>

        {/* legs */}
        {[
          [-0.04, 0.11],
          [0.04, 0.11],
          [-0.045, -0.11],
          [0.045, -0.11],
        ].map(([x, z], i) => (
          <group key={i} position={[x, -0.02, z]} ref={(g) => { legs.current[i] = g; }}>
            <mesh material={i < 2 ? plainFur : furMat} position={[0, -0.07, 0]} castShadow>
              <capsuleGeometry args={[0.017, 0.1, 4, 10]} />
            </mesh>
            <mesh material={white} position={[0, -0.135, 0.008]} scale={[1, 0.7, 1.3]}>
              <sphereGeometry args={[0.02, 12, 10]} />
            </mesh>
          </group>
        ))}

        {/* tail: seven tapering segments chained together */}
        <group position={[0, 0.02, -0.17]}>
          <TailChain refs={tail} furMat={furMat} tip={dark} />
        </group>

        {/* head */}
        <group ref={head} position={[0, 0.09, 0.2]}>
          <mesh material={furMat} rotation={ROT} scale={[0.062, 0.058, 0.055]} castShadow>
            <sphereGeometry args={[1, 28, 20]} />
          </mesh>
          {/* cheeks / muzzle */}
          {[-1, 1].map((s) => (
            <mesh key={s} material={white} position={[s * 0.016, -0.02, 0.045]} scale={[0.022, 0.018, 0.018]}>
              <sphereGeometry args={[1, 12, 10]} />
            </mesh>
          ))}
          <mesh material={white} position={[0, -0.033, 0.04]} scale={[0.015, 0.01, 0.012]}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
          <mesh material={pink} position={[0, -0.008, 0.057]} scale={[0.008, 0.006, 0.005]}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
          {/* forehead stripes */}
          {[-0.012, 0, 0.012].map((x) => (
            <mesh key={x} material={dark} position={[x, 0.035, 0.035]} rotation={[-0.6, 0, 0]} scale={[0.003, 0.014, 0.003]}>
              <sphereGeometry args={[1, 6, 6]} />
            </mesh>
          ))}
          {/* ears */}
          <group ref={ear} position={[-0.033, 0.045, 0]}>
            <Ear side={-1} furMat={plainFur} inner={pink} />
          </group>
          <group position={[0.033, 0.045, 0]}>
            <Ear side={1} furMat={plainFur} inner={pink} />
          </group>
          {/* eyes: open (green, slit pupils) / shut (a dark line) */}
          <group ref={eyesOpen}>
            {[-1, 1].map((s) => (
              <group key={s} position={[s * 0.025, 0.009, 0.045]} rotation={[0, s * 0.38, 0]}>
                {/* dark rim, iris (lit so it reads at a distance), pupil and catchlight */}
                <mesh scale={[0.0155, 0.0128, 0.007]}>
                  <sphereGeometry args={[1, 20, 14]} />
                  <meshStandardMaterial color="#1a120c" roughness={0.6} />
                </mesh>
                <mesh position={[0, 0, 0.0028]} scale={[0.0132, 0.0108, 0.0055]}>
                  <sphereGeometry args={[1, 20, 14]} />
                  <meshStandardMaterial color="#c6e04a" roughness={0.12} emissive="#9fc23a" emissiveIntensity={0.55} />
                </mesh>
                <mesh position={[0, 0, 0.0068]} scale={[0.0042, 0.0092, 0.0022]}>
                  <sphereGeometry args={[1, 14, 10]} />
                  <meshStandardMaterial color="#060606" roughness={0.05} />
                </mesh>
                <mesh position={[s * -0.0035, 0.0038, 0.0085]}>
                  <sphereGeometry args={[0.0019, 8, 6]} />
                  <meshBasicMaterial color="#ffffff" toneMapped={false} />
                </mesh>
              </group>
            ))}
          </group>
          <group ref={eyesShut}>
            {[-1, 1].map((s) => (
              <mesh key={s} material={dark} position={[s * 0.024, 0.006, 0.05]} rotation={[0, s * 0.35, s * 0.15]} scale={[0.011, 0.0018, 0.003]}>
                <sphereGeometry args={[1, 8, 6]} />
              </mesh>
            ))}
          </group>
          {/* whiskers */}
          {[-1, 1].map((s) =>
            [-0.12, 0, 0.12].map((a) => (
              <mesh key={`${s}${a}`} position={[s * 0.045, -0.02, 0.045]} rotation={[0, s * -0.25, a + s * 0.05]}>
                <boxGeometry args={[0.065, 0.0007, 0.0007]} />
                <meshBasicMaterial color="#f6f1ea" />
              </mesh>
            )),
          )}
        </group>
      </group>
    </group>
  );
}

function Ear({ side, furMat, inner }: { side: number; furMat: THREE.Material; inner: THREE.Material }) {
  return (
    <group rotation={[-0.15, 0, side * -0.3]}>
      <mesh material={furMat} position={[0, 0.02, 0]} scale={[1, 1, 0.55]} castShadow>
        <coneGeometry args={[0.022, 0.045, 12]} />
      </mesh>
      <mesh material={inner} position={[0, 0.018, 0.007]} scale={[0.62, 0.75, 0.3]}>
        <coneGeometry args={[0.022, 0.045, 12]} />
      </mesh>
    </group>
  );
}

function TailChain({ refs, furMat, tip }: { refs: React.RefObject<(THREE.Group | null)[]>; furMat: THREE.Material; tip: THREE.Material }) {
  const N = 7;
  const L = 0.04;
  const build = (i: number): React.ReactNode => {
    if (i >= N) return null;
    const r = 0.016 * (1 - i / (N + 3));
    return (
      <group ref={(g) => { refs.current[i] = g; }} position={[0, 0, i === 0 ? 0 : -L]}>
        <mesh material={i >= N - 2 ? tip : furMat} position={[0, 0, -L / 2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <capsuleGeometry args={[r, L * 0.8, 4, 8]} />
        </mesh>
        {build(i + 1)}
      </group>
    );
  };
  return <>{build(0)}</>;
}

/** The cat's round bed (stays put while the cat is out). */
export function CatBed({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, 0.6, 0]}>
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <cylinderGeometry args={[0.34, 0.36, 0.08, 40]} />
        <meshStandardMaterial color="#5f7d9c" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.11, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <torusGeometry args={[0.3, 0.075, 18, 48]} />
        <meshStandardMaterial color="#6f8fb0" roughness={0.95} />
      </mesh>
    </group>
  );
}
