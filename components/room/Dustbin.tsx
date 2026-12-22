"use client";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { useStore } from "@/lib/store";
import { sfx } from "@/lib/audio";
import { damp, setCursor, useAnim } from "../scenes/common";

/*
 * A pedal bin by the wall with crumpled paper in it. The cat sometimes knocks
 * it over (it sets `binUp` to false): the bin topples, the lid flaps open and
 * the paper balls bounce across the floor. Click the bin to stand it back up,
 * then drag the paper balls back in. Furniture-space coordinates.
 */

export const BIN = { x: -3.72, z: -0.2 };
const R = 0.13; // body radius (top)
const H = 0.34; // body height
const BALL_R = 0.034;
const N = 5;
const FLOOR = BALL_R;
const BOUNDS = { minX: -3.95 + BALL_R, maxX: 2.75, minZ: -3.95 + BALL_R, maxZ: 2.75 };

/** Where a ball rests inside the upright bin (piled near the top, a couple poking out). */
const slot = (i: number) => {
  const a = i * 2.3;
  const r = i < 3 ? 0.05 : 0.025;
  return new THREE.Vector3(BIN.x + Math.cos(a) * r, H - 0.055 + Math.floor(i / 3) * 0.04, BIN.z + Math.sin(a) * r);
};

type Ball = { pos: THREE.Vector3; vel: THREE.Vector3; state: "inside" | "air" | "floor" | "drag" | "drop"; t: number; from: THREE.Vector3; to: THREE.Vector3; spin: THREE.Vector3 };

/** A crumpled-paper ball: a subdivided icosahedron, dented consistently so the faces stay closed. */
function crumpled(seed: number) {
  const g = new THREE.IcosahedronGeometry(1, 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 7.1 + seed) * Math.sin(v.y * 6.3 - seed * 1.7) * Math.sin(v.z * 8.2 + seed * 0.6);
    v.multiplyScalar(1 + n * 0.32);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); // non-indexed: faceted, like creased paper
  return g;
}

export default function Dustbin() {
  const root = useRef<THREE.Group>(null);
  const pivot = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  const ballRefs = useRef<(THREE.Mesh | null)[]>([]);
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);

  const geos = useMemo(() => Array.from({ length: N }, (_, i) => crumpled(i * 3.7 + 1)), []);
  const st = useRef({
    up: true,
    fall: 0, // 0 upright … 1 on its side
    spillAt: -1, // time the balls get thrown out
    t: 0,
    lid: 0,
    balls: Array.from({ length: N }, (_, i): Ball => ({
      pos: slot(i),
      vel: new THREE.Vector3(),
      state: "inside",
      t: 0,
      from: new THREE.Vector3(),
      to: new THREE.Vector3(),
      spin: new THREE.Vector3(((i * 37) % 10) / 10, 0.5, ((i * 53) % 10) / 10),
    })),
  });
  const tmp = useMemo(() => ({ plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.22), ray: new THREE.Raycaster(), hit: new THREE.Vector3(), ndc: new THREE.Vector2() }), []);

  useAnim((_, __, raw) => {
    const s = st.current;
    const dt = Math.min(raw, 0.05);
    s.t += dt;
    const store = useStore.getState();

    // the cat knocked it over / you stood it back up
    if (store.binUp !== s.up) {
      s.up = store.binUp;
      if (!s.up) {
        s.spillAt = s.t + 0.22;
        sfx("binFall");
      } else sfx("binUp");
    }

    // topple with a little bounce, or ease back upright
    if (!s.up) {
      s.fall = Math.min(1, s.fall + dt / 0.5);
    } else s.fall = THREE.MathUtils.lerp(s.fall, 0, damp(7, dt));
    const f = s.up ? s.fall : s.fall < 1 ? s.fall * s.fall : 1 + Math.sin(Math.min(1, (s.t - s.spillAt) * 3) * Math.PI) * 0.04 * Math.max(0, 1 - (s.t - s.spillAt));
    if (pivot.current) pivot.current.rotation.z = -f * (Math.PI / 2 - 0.08); // rests slightly propped on its lid

    // throw the paper out once the bin is on its way down
    if (!s.up && s.spillAt > 0 && s.t >= s.spillAt) {
      s.spillAt = -1;
      s.balls.forEach((b, i) => {
        if (b.state !== "inside") return;
        b.state = "air";
        b.pos.set(BIN.x + 0.22 + Math.random() * 0.06, 0.12 + Math.random() * 0.06, BIN.z + (Math.random() - 0.5) * 0.12);
        b.vel.set(0.9 + Math.random() * 1.1, 0.6 + Math.random() * 0.8, (Math.random() - 0.5) * (1.2 + i * 0.15));
      });
    }

    // lid: propped open by paper when full, flung open when tipped
    const inside = s.balls.filter((b) => b.state === "inside").length;
    const lidTarget = !s.up ? 1.9 : inside >= 4 ? 0.42 : inside >= 1 ? 0.18 : 0;
    s.lid = THREE.MathUtils.lerp(s.lid, lidTarget, damp(!s.up ? 10 : 6, dt));
    if (lid.current) lid.current.rotation.z = s.lid;

    // balls
    s.balls.forEach((b, i) => {
      if (b.state === "air" || b.state === "floor") {
        if (b.state === "air") b.vel.y -= 9.8 * dt;
        b.pos.addScaledVector(b.vel, dt);
        if (b.pos.y <= FLOOR) {
          b.pos.y = FLOOR;
          if (b.vel.y < -0.4) {
            b.vel.y *= -0.35;
            b.vel.x *= 0.75;
            b.vel.z *= 0.75;
          } else {
            b.vel.y = 0;
            b.state = "floor";
          }
        }
        if (b.state === "floor") b.vel.multiplyScalar(Math.exp(-2.6 * dt)); // paper rolls, then stops
        // keep inside the room
        if (b.pos.x < BOUNDS.minX || b.pos.x > BOUNDS.maxX) b.vel.x *= -0.4;
        if (b.pos.z < BOUNDS.minZ || b.pos.z > BOUNDS.maxZ) b.vel.z *= -0.4;
        b.pos.x = THREE.MathUtils.clamp(b.pos.x, BOUNDS.minX, BOUNDS.maxX);
        b.pos.z = THREE.MathUtils.clamp(b.pos.z, BOUNDS.minZ, BOUNDS.maxZ);
      } else if (b.state === "drop") {
        b.t = Math.min(1, b.t + dt / 0.38);
        b.pos.lerpVectors(b.from, b.to, b.t);
        b.pos.y += Math.sin(b.t * Math.PI) * 0.12;
        if (b.t >= 1) {
          b.state = "inside";
          sfx("paperIn");
        }
      } else if (b.state === "inside") {
        b.pos.lerp(slot(i), damp(10, dt));
      }
      const m = ballRefs.current[i];
      if (m) {
        m.position.copy(b.pos);
        const rolling = b.state === "floor" || b.state === "air" ? b.vel.length() : 0;
        m.rotation.x += (b.spin.x - 0.5) * rolling * dt * 18;
        m.rotation.z += (b.spin.z - 0.5) * rolling * dt * 18;
      }
    });
  });

  /* ── dragging a paper ball ── */
  const pointerToFloor = (clientX: number, clientY: number) => {
    const rect = gl.domElement.getBoundingClientRect();
    tmp.ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    tmp.ray.setFromCamera(tmp.ndc, camera);
    if (!tmp.ray.ray.intersectPlane(tmp.plane, tmp.hit)) return null;
    return root.current ? root.current.worldToLocal(tmp.hit.clone()) : null;
  };

  const startDrag = (i: number) => (e: ThreeEvent<PointerEvent>) => {
    const s = st.current;
    const b = s.balls[i];
    if (b.state === "inside" || b.state === "drop") return;
    e.stopPropagation();
    b.state = "drag";
    b.vel.set(0, 0, 0);
    useStore.getState().set({ dragging: true });
    document.body.style.cursor = "grabbing";
    const move = (ev: PointerEvent) => {
      const p = pointerToFloor(ev.clientX, ev.clientY);
      if (!p) return;
      p.x = THREE.MathUtils.clamp(p.x, BOUNDS.minX, BOUNDS.maxX);
      p.z = THREE.MathUtils.clamp(p.z, BOUNDS.minZ, BOUNDS.maxZ);
      b.pos.lerp(p, 0.6); // held a little above the floor
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      useStore.getState().set({ dragging: false });
      document.body.style.cursor = "";
      const near = Math.hypot(b.pos.x - BIN.x, b.pos.z - BIN.z) < 0.26;
      if (s.up && s.fall < 0.05 && near) {
        // drop it in
        const filled = s.balls.filter((x) => x.state === "inside" || x.state === "drop").length;
        b.from.copy(b.pos);
        b.to.copy(slot(filled));
        b.t = 0;
        b.state = "drop";
      } else {
        b.state = "air"; // let go: it falls back to the floor
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const white = <meshPhysicalMaterial color="#efedea" roughness={0.35} clearcoat={0.6} clearcoatRoughness={0.25} />;
  const steel = <meshStandardMaterial color="#b9bdc2" roughness={0.3} metalness={0.9} />;

  return (
    <group ref={root}>
      {/* bin: pivots on its front-bottom edge so it topples into the room */}
      <group position={[BIN.x + R, 0, BIN.z]}>
        <group ref={pivot}>
          <group
            position={[-R, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              if (!useStore.getState().binUp) useStore.getState().set({ binUp: true });
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              if (!useStore.getState().binUp) setCursor(true);
            }}
            onPointerOut={() => setCursor(false)}
          >
            <mesh position={[0, H / 2, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[R, R - 0.015, H, 48, 1, true]} />
              {white}
            </mesh>
            <mesh position={[0, H / 2, 0]}>
              <cylinderGeometry args={[R - 0.004, R - 0.019, H - 0.004, 40, 1, true]} />
              <meshStandardMaterial color="#3a3d42" roughness={0.8} side={THREE.BackSide} />
            </mesh>
            <mesh position={[0, 0.004, 0]} receiveShadow>
              <cylinderGeometry args={[R - 0.015, R - 0.015, 0.008, 40]} />
              <meshStandardMaterial color="#d9d6d1" roughness={0.6} />
            </mesh>
            {/* steel band round the rim and the foot */}
            <mesh position={[0, H - 0.012, 0]}>
              <cylinderGeometry args={[R + 0.002, R + 0.001, 0.024, 48, 1, true]} />
              {steel}
            </mesh>
            <mesh position={[0, 0.01, 0]}>
              <cylinderGeometry args={[R - 0.012, R - 0.014, 0.02, 48, 1, true]} />
              {steel}
            </mesh>
            {/* foot pedal on the room side */}
            <mesh position={[R + 0.012, 0.02, 0]} castShadow>
              <boxGeometry args={[0.04, 0.012, 0.07]} />
              {steel}
            </mesh>
            {/* lid, hinged at the back (wall side) */}
            <group ref={lid} position={[-R, H + 0.002, 0]}>
              <mesh position={[R, 0.012, 0]} castShadow>
                <cylinderGeometry args={[R + 0.006, R + 0.006, 0.02, 48]} />
                {steel}
              </mesh>
              <mesh position={[R, 0.022, 0]} scale={[1, 0.22, 1]}>
                <sphereGeometry args={[R + 0.004, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
                {steel}
              </mesh>
            </group>
          </group>
        </group>
      </group>

      {/* crumpled paper */}
      {geos.map((g, i) => (
        <mesh
          key={i}
          ref={(m) => {
            ballRefs.current[i] = m;
          }}
          geometry={g}
          scale={BALL_R}
          castShadow
          onPointerDown={startDrag(i)}
          onClick={(e) => e.stopPropagation()}
          onPointerOver={(e) => {
            const b = st.current.balls[i];
            if (b.state === "inside" || b.state === "drop") return;
            e.stopPropagation();
            document.body.style.cursor = "grab";
          }}
          onPointerOut={() => {
            if (st.current.balls[i].state !== "drag") document.body.style.cursor = "";
          }}
        >
          <meshStandardMaterial color={i % 2 ? "#f3efe6" : "#ece6d8"} roughness={0.95} flatShading />
          {/* bigger, invisible grab area */}
          <mesh scale={2}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </mesh>
      ))}
    </group>
  );
}
