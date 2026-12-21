"use client";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import { damp, setCursor, useAnim } from "../scenes/common";
import { useStore } from "@/lib/store";
import { useCanvasTexture } from "./textures";

/** Queen bed under the window: upholstered channel headboard, quilted duvet, layered pillows, a throw and a nightstand. */
export function Bed() {
  const L = 2.15; // length along x
  const W = 1.7; // width along z
  const x0 = -4 + 0.03; // headboard side
  const cx = x0 + L / 2;
  const cz = 1.9;
  const FRAME_TOP = 0.3;
  const MAT_TOP = FRAME_TOP + 0.24;
  const duvetL = L * 0.74;
  const duvetX = x0 + L - duvetL / 2 + 0.03;

  const quilt = useCanvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    // diamond quilting with soft puffs between stitches
    const step = 64;
    for (let y = -step; y < h + step; y += step)
      for (let x = -step; x < w + step; x += step) {
        const grd = g.createRadialGradient(x + step / 2, y + step / 2, 4, x + step / 2, y + step / 2, step * 0.7);
        grd.addColorStop(0, "rgba(255,255,255,0.0)");
        grd.addColorStop(1, "rgba(0,0,0,0.10)");
        g.fillStyle = grd;
        g.fillRect(x, y, step, step);
      }
    g.strokeStyle = "rgba(0,0,0,0.22)";
    g.lineWidth = 2;
    g.setLineDash([6, 5]);
    for (let k = -h; k < w + h; k += step) {
      g.beginPath();
      g.moveTo(k, 0);
      g.lineTo(k + h, h);
      g.stroke();
      g.beginPath();
      g.moveTo(k, h);
      g.lineTo(k + h, 0);
      g.stroke();
    }
  }, [], [3, 2]);

  const knit = useCanvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16)
      for (let y = 0; y < h; y += 12) {
        g.strokeStyle = "rgba(0,0,0,0.18)";
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(x + 2, y);
        g.lineTo(x + 8, y + 10);
        g.lineTo(x + 14, y);
        g.stroke();
      }
  }, [], [3, 3]);

  const wood = <meshStandardMaterial color="#8a5a3a" roughness={0.6} />;
  const fabric = <meshStandardMaterial color="#cbbda9" roughness={0.95} />;
  const sheet = <meshStandardMaterial color="#f3f1ec" roughness={0.95} />;
  const duvet = <meshStandardMaterial color="#6f8f7a" map={quilt} roughness={0.95} />;
  const throwMat = <meshStandardMaterial color="#d2a35a" map={knit} roughness={1} />;

  return (
    <group>
      {/* platform frame on tapered legs */}
      <RoundedBox args={[L, 0.2, W + 0.06]} radius={0.03} smoothness={3} position={[cx, FRAME_TOP - 0.1, cz]} castShadow receiveShadow>
        {wood}
      </RoundedBox>
      {[
        [x0 + 0.12, cz - W / 2 + 0.1],
        [x0 + 0.12, cz + W / 2 - 0.1],
        [x0 + L - 0.12, cz - W / 2 + 0.1],
        [x0 + L - 0.12, cz + W / 2 - 0.1],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.05, z]} castShadow>
          <cylinderGeometry args={[0.035, 0.022, 0.1, 12]} />
          {wood}
        </mesh>
      ))}

      {/* headboard: wood surround with upholstered vertical channels */}
      <RoundedBox args={[0.08, 0.98, W + 0.18]} radius={0.03} smoothness={3} position={[x0 + 0.04, 0.55, cz]} castShadow receiveShadow>
        {wood}
      </RoundedBox>
      {Array.from({ length: 8 }).map((_, i) => {
        const cw = (W + 0.06) / 8;
        return (
          <RoundedBox key={i} args={[0.08, 0.66, cw - 0.008]} radius={0.035} smoothness={4} position={[x0 + 0.1, 0.7, cz - (W + 0.06) / 2 + cw * (i + 0.5)]} castShadow>
            {fabric}
          </RoundedBox>
        );
      })}

      {/* mattress with piped edge */}
      <RoundedBox args={[L - 0.14, 0.24, W - 0.06]} radius={0.06} smoothness={4} position={[cx + 0.05, FRAME_TOP + 0.12, cz]} castShadow receiveShadow>
        {sheet}
      </RoundedBox>

      {/* quilted duvet: top, drapes over both sides and the foot */}
      <RoundedBox args={[duvetL, 0.08, W + 0.04]} radius={0.035} smoothness={4} position={[duvetX, MAT_TOP + 0.03, cz]} castShadow receiveShadow>
        {duvet}
      </RoundedBox>
      {[-1, 1].map((s) => (
        <RoundedBox key={s} args={[duvetL, 0.3, 0.035]} radius={0.015} smoothness={3} position={[duvetX, MAT_TOP - 0.12, cz + s * (W / 2 + 0.035)]} castShadow>
          {duvet}
        </RoundedBox>
      ))}
      <RoundedBox args={[0.035, 0.3, W + 0.1]} radius={0.015} smoothness={3} position={[x0 + L + 0.045, MAT_TOP - 0.12, cz]} castShadow>
        {duvet}
      </RoundedBox>
      {/* sheet folded back over the duvet's top edge */}
      <RoundedBox args={[0.2, 0.09, W + 0.06]} radius={0.04} smoothness={4} position={[duvetX - duvetL / 2 + 0.1, MAT_TOP + 0.045, cz]} castShadow>
        {sheet}
      </RoundedBox>

      {/* knit throw across the foot, hanging over one side */}
      <RoundedBox args={[0.45, 0.04, W + 0.12]} radius={0.018} smoothness={3} position={[x0 + L - 0.32, MAT_TOP + 0.09, cz]} castShadow>
        {throwMat}
      </RoundedBox>
      <RoundedBox args={[0.45, 0.34, 0.03]} radius={0.012} smoothness={2} position={[x0 + L - 0.32, MAT_TOP - 0.08, cz + W / 2 + 0.07]} rotation={[0.05, 0, 0]} castShadow>
        {throwMat}
      </RoundedBox>

      {/* pillows: two sleeping pillows leaning on the headboard, cushions in front */}
      {[-0.4, 0.4].map((dz) => (
        <RoundedBox key={dz} args={[0.2, 0.42, 0.7]} radius={0.09} smoothness={5} position={[x0 + 0.25, MAT_TOP + 0.17, cz + dz]} rotation={[0, 0, -0.32]} castShadow>
          {sheet}
        </RoundedBox>
      ))}
      {[
        { dz: -0.42, c: "#c27a52", r: 0.08 },
        { dz: 0.42, c: "#8fa58a", r: -0.08 },
      ].map((p) => (
        <RoundedBox key={p.dz} args={[0.14, 0.36, 0.38]} radius={0.07} smoothness={5} position={[x0 + 0.47, MAT_TOP + 0.15, cz + p.dz]} rotation={[p.r, 0, -0.38]} castShadow>
          <meshStandardMaterial color={p.c} roughness={1} />
        </RoundedBox>
      ))}
      <RoundedBox args={[0.13, 0.22, 0.5]} radius={0.06} smoothness={5} position={[x0 + 0.55, MAT_TOP + 0.1, cz]} rotation={[0, 0, -0.35]} castShadow>
        <meshStandardMaterial color="#d2a35a" map={knit} roughness={1} />
      </RoundedBox>

      <Nightstand position={[x0 + 0.27, 0, cz - W / 2 - 0.32]} />
    </group>
  );
}

/** Small wooden nightstand with a drawer, a few books and a lamp that glows at night. */
function Nightstand({ position }: { position: [number, number, number] }) {
  const shade = useRef<THREE.MeshStandardMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  const level = useRef(1);
  useAnim((_, __, raw) => {
    const s = useStore.getState();
    level.current = THREE.MathUtils.lerp(level.current, s.bedLamp ? 1 : 0, s.reducedMotion ? 1 : damp(10, raw));
    const l = level.current;
    if (shade.current) shade.current.emissiveIntensity = 0.05 + l * 1.2;
    if (light.current) light.current.intensity = l * 1.4;
  });
  const wood = <meshStandardMaterial color="#8a5a3a" roughness={0.6} />;
  return (
    <group position={position}>
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 0.18, 0.06, sz * 0.17]} castShadow>
            <cylinderGeometry args={[0.018, 0.014, 0.12, 10]} />
            {wood}
          </mesh>
        )),
      )}
      <RoundedBox args={[0.46, 0.4, 0.42]} radius={0.02} smoothness={3} position={[0, 0.32, 0]} castShadow receiveShadow>
        {wood}
      </RoundedBox>
      {/* drawer front (faces into the room, +x) */}
      <RoundedBox args={[0.01, 0.16, 0.36]} radius={0.004} smoothness={2} position={[0.232, 0.4, 0]}>
        <meshStandardMaterial color="#9b6a46" roughness={0.55} />
      </RoundedBox>
      <mesh position={[0.24, 0.4, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.012, 0.012, 0.02, 12]} />
        <meshStandardMaterial color="#c9a44a" roughness={0.3} metalness={0.8} />
      </mesh>
      {/* books */}
      {[
        { c: "#2f5d7a", h: 0.035 },
        { c: "#c9c2b5", h: 0.03 },
      ].map((b, i) => (
        <RoundedBox key={i} args={[0.2, b.h, 0.15]} radius={0.004} smoothness={2} position={[0.06, 0.52 + b.h / 2 + i * 0.035, 0.08]} rotation={[0, 0.2 * i, 0]} castShadow>
          <meshStandardMaterial color={b.c} roughness={0.8} />
        </RoundedBox>
      ))}
      {/* lamp — click to switch */}
      <group
        position={[-0.06, 0.52, -0.08]}
        onClick={(e) => {
          e.stopPropagation();
          useStore.getState().set({ bedLamp: !useStore.getState().bedLamp });
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setCursor(true);
        }}
        onPointerOut={() => setCursor(false)}
      >
        <mesh position={[0, 0.08, 0]} castShadow>
          <sphereGeometry args={[0.07, 24, 16]} />
          <meshStandardMaterial color="#efe9df" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.12, 8]} />
          <meshStandardMaterial color="#c9a44a" roughness={0.3} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0.29, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.11, 0.13, 28, 1, true]} />
          <meshStandardMaterial ref={shade} color="#f6ead6" emissive="#ffc98a" emissiveIntensity={0.5} roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
        <pointLight ref={light} position={[0, 0.26, 0]} color="#ffc98a" intensity={0} distance={1.6} decay={1.6} />
      </group>
    </group>
  );
}


/** Wrinkled, floor-flattened fabric blob (unit sphere scaled to sx, sy, sz). */
function fabricBlob(sx: number, sy: number, sz: number, seed: number, flatBelow = -0.6) {
  const g = new THREE.SphereGeometry(1, 72, 48);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const a = Math.atan2(v.z, v.x);
    let { x, y, z } = v;
    if (y < flatBelow) y = flatBelow + (y - flatBelow) * 0.1;
    const band = Math.max(0, 1 - Math.abs(y) * 1.3);
    const w = (Math.sin(a * 6 + y * 4 + seed) * 0.03 + Math.sin(a * 11 - y * 7 + seed * 2) * 0.014) * band;
    x *= 1 + w;
    z *= 1 + w;
    y += Math.sin(a * 4 + seed) * 0.02 * band;
    p.setXYZ(i, x * sx, y * sy, z * sz);
  }
  g.computeVertexNormals();
  return g;
}

/** Bean bag chair: a squashy seat cushion merged with a backrest lobe that leans back. */
export function BeanBag({ position, rotY = 0, color = "#c98863" }: { position: [number, number, number]; rotY?: number; color?: string }) {
  const seat = useMemo(() => fabricBlob(0.5, 0.26, 0.48, 1, -0.55), []);
  const back = useMemo(() => fabricBlob(0.44, 0.36, 0.25, 4, -0.9), []);
  const fabric = useCanvasTexture(256, 256, (g, w, h) => {
    // fine corduroy ribs
    g.fillStyle = "#fff";
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      const grd = g.createLinearGradient(x, 0, x + 8, 0);
      grd.addColorStop(0, "rgba(0,0,0,0.16)");
      grd.addColorStop(0.5, "rgba(255,255,255,0)");
      grd.addColorStop(1, "rgba(0,0,0,0.16)");
      g.fillStyle = grd;
      g.fillRect(x, 0, 8, h);
    }
  }, [], [6, 3]);
  const mat = <meshPhysicalMaterial color={color} map={fabric} roughness={0.92} sheen={1} sheenColor="#ffd2b8" sheenRoughness={0.55} />;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* seat: base sits on the floor (flattened at -0.55 × 0.26) */}
      <mesh geometry={seat} position={[0, 0.143, 0.06]} castShadow receiveShadow>
        {mat}
      </mesh>
      {/* backrest lobe, leaning back */}
      <mesh geometry={back} position={[0, 0.31, -0.16]} rotation={[-0.38, 0, 0]} castShadow receiveShadow>
        {mat}
      </mesh>
      {/* piped seam around the base */}
      <mesh position={[0, 0.05, 0.06]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.96, 1]}>
        <torusGeometry args={[0.43, 0.011, 8, 72]} />
        <meshStandardMaterial color="#8f5538" roughness={0.9} />
      </mesh>
    </group>
  );
}

/** A tall leafy floor plant in a white pot (decor). */
export function TallPlant({ position }: { position: [number, number, number] }) {
  const leaves = Array.from({ length: 22 }, (_, i) => {
    const a = i * 2.4;
    const h = 0.55 + (i % 7) * 0.12;
    return { a, h, tilt: 0.5 + (i % 3) * 0.18, s: 0.8 + (i % 4) * 0.12 };
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.26, 0.2, 0.52, 28]} />
        <meshStandardMaterial color="#efebe6" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.24, 24]} />
        <meshStandardMaterial color="#3b2a1e" roughness={1} />
      </mesh>
      {/* stems + leaves */}
      {leaves.map((l, i) => (
        <group key={i} position={[0, 0.5, 0]} rotation={[0, l.a, 0]}>
          <mesh position={[0, l.h / 2, 0.06]} rotation={[0.12, 0, 0]}>
            <cylinderGeometry args={[0.008, 0.01, l.h, 5]} />
            <meshStandardMaterial color="#4a6b3a" roughness={0.8} />
          </mesh>
          <mesh position={[0, l.h, 0.16]} rotation={[l.tilt, 0, 0]} scale={[0.13 * l.s, 0.03, 0.22 * l.s]} castShadow>
            <sphereGeometry args={[1, 12, 8]} />
            <meshStandardMaterial color={i % 3 ? "#2f6b45" : "#3f8a58"} roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
