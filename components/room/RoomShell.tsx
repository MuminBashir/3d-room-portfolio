"use client";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import { profile } from "@/lib/content";
import { C, Glow, damp, rng, setCursor, useAnim } from "../scenes/common";
import { useStore } from "@/lib/store";
import type { ThreeEvent } from "@react-three/fiber";
import { fontVar, useCanvasTexture } from "./textures";
import { daylight, istHours } from "@/lib/time";

/** Room block: 8 × 8 floor, back wall at z = -4, left wall at x = -4, wall height 4. */
export const ROOM = { half: 4, height: 4, wall: 0.22, slab: 0.4 };

export default function RoomShell({ shadows }: { shadows: boolean }) {
  const { half, height, wall, slab } = ROOM;

  const floorTex = useCanvasTexture(1024, 1024, (g, w, h) => {
    // dark wooden planks
    const r = rng(3);
    const rows = 16;
    for (let i = 0; i < rows; i++) {
      const y = (i / rows) * h;
      let x = -r() * 300;
      while (x < w) {
        const len = 260 + r() * 260;
        const l = 24 + r() * 7;
        g.fillStyle = `hsl(28, 16%, ${l}%)`;
        g.fillRect(x, y, len, h / rows);
        g.fillStyle = "rgba(0,0,0,0.35)";
        g.fillRect(x, y, 2, h / rows);
        x += len;
      }
      g.fillStyle = "rgba(0,0,0,0.45)";
      g.fillRect(0, y, w, 2);
    }
  });

  const wallTex = useCanvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = "#2a3a47";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,255,255,0.05)";
    g.lineWidth = 2;
    for (let x = 0; x <= w; x += 128) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.fillRect(0, h - 40, w, 40); // skirting shade
  }, [], [4, 1]);

  return (
    <group>
      {/* floor slab */}
      <mesh position={[0, -slab / 2, 0]} receiveShadow>
        <boxGeometry args={[half * 2, slab, half * 2]} />
        <meshStandardMaterial color="#141c24" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={shadows}>
        <planeGeometry args={[half * 2, half * 2]} />
        <meshStandardMaterial map={floorTex} roughness={0.75} metalness={0.05} />
      </mesh>

      {/* back wall */}
      <mesh position={[0, height / 2 - slab / 2, -half - wall / 2]} receiveShadow={shadows}>
        <boxGeometry args={[half * 2 + wall * 2, height + slab, wall]} />
        <meshStandardMaterial map={wallTex} roughness={0.95} />
      </mesh>
      {/* left wall (with a window opening drawn as an inset panel) */}
      <mesh position={[-half - wall / 2, height / 2 - slab / 2, 0]} receiveShadow={shadows}>
        <boxGeometry args={[wall, height + slab, half * 2]} />
        <meshStandardMaterial map={wallTex} roughness={0.95} />
      </mesh>

      {/* emissive LED trims — floor edges and wall tops */}
      {[
        { p: [0, 0.012, half - 0.01], s: [half * 2, 0.02, 0.02] },
        { p: [half - 0.01, 0.012, 0], s: [0.02, 0.02, half * 2] },
        { p: [0, height, -half - wall / 2], s: [half * 2 + wall * 2, 0.025, wall + 0.01] },
        { p: [-half - wall / 2, height, 0], s: [wall + 0.01, 0.025, half * 2] },
      ].map((t, i) => (
        <mesh key={i} position={t.p as [number, number, number]}>
          <boxGeometry args={t.s as [number, number, number]} />
          <meshBasicMaterial color={C.mint} toneMapped={false} />
        </mesh>
      ))}
      {/* skirting LED on back wall */}
      <mesh position={[0, 0.06, -half + 0.01]}>
        <boxGeometry args={[half * 2, 0.012, 0.01]} />
        <meshBasicMaterial color={C.signal} transparent opacity={0.5} toneMapped={false} />
      </mesh>

      <Window />
      <NeonSign />
      <Rug />
      <Plant position={[-3.4, 0, -1.8]} />
      <FloorLamp position={[-3.4, 0, 1.15]} />
    </group>
  );
}

function Window() {
  const sky = useCanvasTexture(512, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#0a1626");
    grd.addColorStop(1, "#16324a");
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    const r = rng(9);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(242,244,240,${0.3 + r() * 0.6})`;
      g.fillRect(r() * w, r() * h * 0.6, 1.5, 1.5);
    }
    // distant city skyline with lit windows
    for (let x = 0; x < w; ) {
      const bw = 30 + r() * 50;
      const bh = 80 + r() * 200;
      g.fillStyle = "#0b1420";
      g.fillRect(x, h - bh, bw, bh);
      for (let yy = h - bh + 8; yy < h - 6; yy += 14)
        for (let xx = x + 5; xx < x + bw - 6; xx += 10)
          if (r() > 0.72) {
            g.fillStyle = r() > 0.5 ? "rgba(230,161,90,0.8)" : "rgba(117,185,242,0.7)";
            g.fillRect(xx, yy, 4, 6);
          }
      x += bw + 4;
    }
    // moon
    g.fillStyle = "rgba(242,244,240,0.9)";
    g.beginPath();
    g.arc(w * 0.75, h * 0.18, 18, 0, Math.PI * 2);
    g.fill();
  });
  const daySky = useCanvasTexture(256, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#5d9fdc");
    grd.addColorStop(0.75, "#cfe6f6");
    grd.addColorStop(1, "#e9d9bf");
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,0.75)"; // a couple of soft clouds
    [[70, 70, 34], [104, 64, 26], [180, 120, 22], [204, 116, 16]].forEach(([x, y, r]) => {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    });
  });
  const dayMat = useRef<THREE.MeshBasicMaterial>(null);
  const winLight = useRef<THREE.PointLight>(null);
  useAnim(() => {
    const d = daylight(istHours());
    if (dayMat.current) dayMat.current.opacity = d;
    if (winLight.current) winLight.current.color.set(d > 0.5 ? "#fff3dc" : C.blue);
  });
  const z = 2.4;
  return (
    <group position={[-ROOM.half + 0.005, 2.1, z]} rotation={[0, Math.PI / 2, 0]}>
      <mesh>
        <planeGeometry args={[1.7, 1.5]} />
        <meshBasicMaterial map={sky} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.002]}>
        <planeGeometry args={[1.7, 1.5]} />
        <meshBasicMaterial ref={dayMat} map={daySky} transparent opacity={0} toneMapped={false} />
      </mesh>
      {/* frame & mullions */}
      {[
        [0, 0.77, 1.82, 0.06],
        [0, -0.77, 1.82, 0.06],
        [0.88, 0, 0.06, 1.6],
        [-0.88, 0, 0.06, 1.6],
        [0, 0, 0.04, 1.5],
        [0, 0.1, 1.7, 0.035],
      ].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0.03]}>
          <boxGeometry args={[w, h, 0.06]} />
          <meshStandardMaterial color="#26313b" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
      {/* sill */}
      <mesh position={[0, -0.82, 0.1]}>
        <boxGeometry args={[1.9, 0.05, 0.22]} />
        <meshStandardMaterial color="#26313b" />
      </mesh>
      <pointLight ref={winLight} position={[0, 0, 0.8]} color={C.blue} intensity={2.2} distance={4} />
    </group>
  );
}

function NeonSign() {
  const tex = useCanvasTexture(1024, 256, (g, w, h) => {
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = C.signal;
    g.shadowBlur = 24;
    g.fillStyle = C.signal;
    g.font = `600 92px ${fontVar("display")}`;
    g.fillText(profile.name.toUpperCase(), w / 2, h * 0.38);
    g.shadowColor = C.mint;
    g.shadowBlur = 14;
    g.fillStyle = C.mint;
    g.font = `500 40px ${fontVar("mono")}`;
    g.fillText("SITE RELIABILITY ENGINEER", w / 2, h * 0.78);
  });
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useAnim(({ clock }, d) => {
    if (!mat.current) return;
    // gentle, slow hum — never a rapid flicker
    mat.current.opacity = d > 0 ? 0.9 + 0.1 * Math.sin(clock.elapsedTime * 1.3) : 1;
  });
  return (
    <group position={[-1.2, 3.25, -ROOM.half + 0.02]}>
      <mesh>
        <planeGeometry args={[2.6, 0.65]} />
        <meshBasicMaterial ref={mat} map={tex} transparent toneMapped={false} />
      </mesh>
    </group>
  );
}

function Rug() {
  const tex = useCanvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = "#182a26";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(183,227,138,0.25)";
    g.lineWidth = 6;
    g.strokeRect(24, 24, w - 48, h - 48);
    g.strokeStyle = "rgba(110,231,183,0.12)";
    g.lineWidth = 2;
    for (let i = 60; i < w - 60; i += 28) {
      g.beginPath();
      g.moveTo(i, 60);
      g.lineTo(i, h - 60);
      g.stroke();
    }
  });
  return (
    <mesh position={[0.6, 0.006, -0.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[3.6, 2.6]} />
      <meshStandardMaterial map={tex} roughness={1} />
    </mesh>
  );
}

function Plant({ position }: { position: [number, number, number] }) {
  const leaves = useMemo(() => {
    const r = rng(21);
    return Array.from({ length: 14 }, () => ({
      rot: [r() * 0.9 - 0.2, r() * Math.PI * 2, r() * 0.4] as [number, number, number],
      s: 0.6 + r() * 0.5,
    }));
  }, []);
  const g = useRef<THREE.Group>(null);
  useAnim(({ clock }, d) => {
    if (g.current && d > 0) g.current.rotation.z = Math.sin(clock.elapsedTime * 0.7) * 0.025;
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.18, 0.5, 24]} />
        <meshStandardMaterial color="#2b343c" roughness={0.6} />
      </mesh>
      <group ref={g} position={[0, 0.5, 0]}>
        {leaves.map((l, i) => (
          <group key={i} rotation={l.rot}>
            <mesh position={[0, 0.35 * l.s, 0]} scale={[0.14 * l.s, 0.42 * l.s, 0.04]} castShadow>
              <sphereGeometry args={[1, 10, 10]} />
              <meshStandardMaterial color={i % 3 ? "#2f6b4f" : "#3f8a63"} roughness={0.7} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function FloorLamp({ position }: { position: [number, number, number] }) {
  const on = useStore((s) => s.floorLamp);
  const cord = useRef<THREE.Group>(null);
  const pulledAt = useRef(-1);
  const level = useRef(1);
  const shade = useRef<THREE.MeshStandardMaterial>(null);
  const glow = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);

  useAnim(({ clock }, _d, raw) => {
    const s = useStore.getState();
    level.current = THREE.MathUtils.lerp(level.current, s.floorLamp ? 1 : 0, s.reducedMotion ? 1 : damp(10, raw));
    const l = level.current;
    if (shade.current) shade.current.emissiveIntensity = 0.05 + l * 0.85;
    if (light.current) light.current.intensity = l * 3;
    if (glow.current) glow.current.visible = l > 0.05;
    // the cord dips when pulled, then springs back
    if (cord.current) {
      if (pulledAt.current === -2) pulledAt.current = clock.elapsedTime;
      const t = pulledAt.current < 0 ? 9 : clock.elapsedTime - pulledAt.current;
      cord.current.position.y = t < 0.5 ? -Math.sin(Math.min(1, t / 0.12) * Math.PI * 0.5) * 0.06 * Math.max(0, 1 - (t - 0.12) / 0.38) : 0;
    }
  });

  const pull = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    pulledAt.current = -2; // start the dip on the next frame
    useStore.getState().set({ floorLamp: !useStore.getState().floorLamp });
  };

  return (
    <group position={position}>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.22, 0.22, 0.04, 24]} />
        <meshStandardMaterial color="#2b343c" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 1.7, 8]} />
        <meshStandardMaterial color="#3a444d" metalness={0.8} />
      </mesh>
      <RoundedBox args={[0.34, 0.3, 0.34]} radius={0.04} position={[0, 1.8, 0]}>
        <meshStandardMaterial ref={shade} color="#e8d6b8" emissive={C.amber} emissiveIntensity={on ? 0.9 : 0.05} transparent opacity={0.92} />
      </RoundedBox>
      <group ref={glow}>
        <Glow color={C.amber} scale={1.4} opacity={0.35} position={[0, 1.8, 0]} />
      </group>
      <pointLight ref={light} position={[0, 1.8, 0]} color="#ffc98a" intensity={on ? 3 : 0} distance={5} castShadow={false} />
      {/* pull cord */}
      <PullCord cord={cord} onPull={pull} />
    </group>
  );
}

function PullCord({ cord, onPull }: { cord: React.RefObject<THREE.Group | null>; onPull: (e: ThreeEvent<MouseEvent>) => void }) {
  return (
    <group position={[0.11, 1.64, 0.11]}>
      <group ref={cord}>
        <mesh position={[0, -0.16, 0]}>
          <cylinderGeometry args={[0.003, 0.003, 0.32, 6]} />
          <meshStandardMaterial color="#b8c2cc" />
        </mesh>
        <mesh position={[0, -0.33, 0]} castShadow>
          <sphereGeometry args={[0.018, 12, 12]} />
          <meshStandardMaterial color="#c9a25e" metalness={0.6} roughness={0.3} />
        </mesh>
        {/* generous grab area */}
        <mesh
          position={[0, -0.25, 0]}
          onClick={onPull}
          onPointerOver={(e) => {
            e.stopPropagation();
            setCursor(true);
          }}
          onPointerOut={() => setCursor(false)}
        >
          <cylinderGeometry args={[0.04, 0.04, 0.24, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}
