"use client";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import { profile } from "@/lib/content";
import { C, Glow, damp, rng, setCursor, useAnim } from "../scenes/common";
import { useStore } from "@/lib/store";
import type { ThreeEvent } from "@react-three/fiber";
import { fontVar, useCanvasTexture, type Draw } from "./textures";
import { daylight, istHours } from "@/lib/time";

/** Room block: 6.8 × 6.8 floor, back wall at z = -3.4, left wall at x = -3.4, wall height 3.5. */
export const ROOM = { half: 3.4, height: 3.5, wall: 0.2, slab: 0.32 };
/** Furniture is authored for an 8 m room; this shift puts it against the walls of the 6.8 m room. */
export const CONTENT_SHIFT: [number, number, number] = [0.6, 0, 0.6];

export default function RoomShell({ shadows }: { shadows: boolean }) {
  const { half, height, wall, slab } = ROOM;

  const floorTex = useCanvasTexture(1024, 1024, (g, w, h) => {
    // warm oak planks with soft grain
    const r = rng(3);
    const rows = 14;
    for (let i = 0; i < rows; i++) {
      const y = (i / rows) * h;
      const ph = h / rows;
      let x = -r() * 300;
      while (x < w) {
        const len = 300 + r() * 300;
        const l = 50 + r() * 9;
        g.fillStyle = `hsl(${27 + r() * 5}, ${44 + r() * 8}%, ${l}%)`;
        g.fillRect(x, y, len, ph);
        // grain
        for (let k = 0; k < 7; k++) {
          g.fillStyle = `rgba(90,50,25,${0.04 + r() * 0.05})`;
          g.fillRect(x, y + r() * ph, len, 1 + r() * 2);
        }
        g.fillStyle = "rgba(60,32,15,0.35)";
        g.fillRect(x, y, 2, ph);
        x += len;
      }
      g.fillStyle = "rgba(60,32,15,0.4)";
      g.fillRect(0, y, w, 2);
    }
  });

  const wallTex = useCanvasTexture(512, 512, (g, w, h) => {
    // matte off-white plaster (light walls pick up the coloured lighting)
    g.fillStyle = "#e9e4de";
    g.fillRect(0, 0, w, h);
    const r = rng(12);
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(0,0,0,0.018)" : "rgba(255,255,255,0.03)";
      g.fillRect(r() * w, r() * h, 2, 2);
    }
  }, [], [3, 1]);

  return (
    <group>
      {/* floor slab */}
      <mesh position={[0, -slab / 2, 0]} receiveShadow>
        <boxGeometry args={[half * 2, slab, half * 2]} />
        <meshStandardMaterial color="#e2dbd2" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={shadows}>
        <planeGeometry args={[half * 2, half * 2]} />
        <meshStandardMaterial map={floorTex} roughness={0.62} metalness={0} />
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

      {/* skirting boards */}
      <mesh position={[0, 0.05, -half + 0.012]} castShadow receiveShadow>
        <boxGeometry args={[half * 2, 0.1, 0.024]} />
        <meshStandardMaterial color="#f4f1ec" roughness={0.6} />
      </mesh>
      <mesh position={[-half + 0.012, 0.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.024, 0.1, half * 2]} />
        <meshStandardMaterial color="#f4f1ec" roughness={0.6} />
      </mesh>

      <Window />
      <NeonSign />
      <Rug />
      <Plant position={[-2.95, 0, -0.5]} scale={1.3} />
      <FloorLamp position={[-2.95, 0, -1.25]} />
    </group>
  );
}

function Window() {
  const W = 1.5;
  const H = 1.4;
  const sky = useCanvasTexture(1024, 960, (g, w, h) => {
    // deep night gradient with a warm-purple city glow at the horizon
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#060b1c");
    grd.addColorStop(0.5, "#101a3a");
    grd.addColorStop(0.78, "#2c2550");
    grd.addColorStop(1, "#4a2c4f");
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    const r = rng(9);
    // stars: mostly faint, a few bright with a soft halo
    for (let i = 0; i < 120; i++) {
      const x = r() * w;
      const y = r() * h * 0.55;
      const big = r() > 0.92;
      g.fillStyle = `rgba(235,240,255,${big ? 0.95 : 0.25 + r() * 0.4})`;
      g.beginPath();
      g.arc(x, y, big ? 1.8 : 0.9, 0, Math.PI * 2);
      g.fill();
      if (big) {
        const halo = g.createRadialGradient(x, y, 0, x, y, 7);
        halo.addColorStop(0, "rgba(200,215,255,0.35)");
        halo.addColorStop(1, "rgba(200,215,255,0)");
        g.fillStyle = halo;
        g.fillRect(x - 7, y - 7, 14, 14);
      }
    }
    // moon with a wide glow
    const mx = w * 0.72;
    const my = h * 0.2;
    const glow = g.createRadialGradient(mx, my, 10, mx, my, 160);
    glow.addColorStop(0, "rgba(220,228,255,0.35)");
    glow.addColorStop(1, "rgba(220,228,255,0)");
    g.fillStyle = glow;
    g.fillRect(mx - 160, my - 160, 320, 320);
    g.fillStyle = "#f2f0e6";
    g.beginPath();
    g.arc(mx, my, 34, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(180,175,160,0.35)"; // a few soft craters
    [[-10, -6, 7], [9, 8, 5], [6, -14, 4]].forEach(([dx, dy, rr]) => {
      g.beginPath();
      g.arc(mx + dx, my + dy, rr, 0, Math.PI * 2);
      g.fill();
    });
    // horizon glow behind the city
    const hg = g.createLinearGradient(0, h * 0.6, 0, h);
    hg.addColorStop(0, "rgba(255,140,120,0)");
    hg.addColorStop(1, "rgba(255,140,120,0.22)");
    g.fillStyle = hg;
    g.fillRect(0, h * 0.6, w, h * 0.4);
    // far skyline: hazy, few lights
    const skyline = (base: number, minH: number, maxH: number, color: string, lit: number, alpha: number) => {
      for (let x = -10; x < w; ) {
        const bw = 40 + r() * 70;
        const bh = minH + r() * (maxH - minH);
        g.fillStyle = color;
        g.fillRect(x, base - bh, bw, bh + 4);
        if (r() > 0.75) g.fillRect(x + bw / 2 - 2, base - bh - 24, 3, 24); // antenna
        for (let yy = base - bh + 10; yy < base - 8; yy += 16)
          for (let xx = x + 7; xx < x + bw - 8; xx += 12)
            if (r() < lit) {
              g.fillStyle = r() > 0.35 ? `rgba(255,200,120,${alpha})` : `rgba(150,200,255,${alpha * 0.8})`;
              g.fillRect(xx, yy, 5, 7);
              g.fillStyle = color;
            }
        x += bw + 3 + r() * 6;
      }
    };
    skyline(h, h * 0.2, h * 0.34, "#1a1d3a", 0.12, 0.5);
    skyline(h, h * 0.1, h * 0.26, "#0b0d1c", 0.2, 0.85);
    // red aircraft lights on a couple of rooftops
    g.fillStyle = "#ff4a4a";
    [[w * 0.18, h * 0.66], [w * 0.61, h * 0.7]].forEach(([x, y]) => {
      g.beginPath();
      g.arc(x, y, 3, 0, Math.PI * 2);
      g.fill();
    });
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
    if (winLight.current) {
      winLight.current.color.set(d > 0.5 ? "#fff3dc" : "#7f8fd8");
      winLight.current.intensity = (0.9 + d * 1.6) * (useStore.getState().curtainsClosed ? 0.35 : 1);
    }
  });
  const frame = <meshStandardMaterial color="#f3f0ea" roughness={0.45} />;
  const z = 2.3;
  return (
    <group position={[-ROOM.half + 0.005, 2.1, z]} rotation={[0, Math.PI / 2, 0]}>
      <mesh>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial map={sky} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.002]}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial ref={dayMat} map={daySky} transparent opacity={0} toneMapped={false} />
      </mesh>
      {/* glass sheen */}
      <mesh position={[0, 0, 0.004]}>
        <planeGeometry args={[W, H]} />
        <meshPhysicalMaterial color="#ffffff" transparent opacity={0.06} roughness={0.05} clearcoat={1} />
      </mesh>
      {/* white frame & mullions */}
      {[
        [0, H / 2 + 0.03, W + 0.12, 0.06],
        [0, -H / 2 - 0.03, W + 0.12, 0.06],
        [W / 2 + 0.03, 0, 0.06, H + 0.12],
        [-W / 2 - 0.03, 0, 0.06, H + 0.12],
        [0, 0, 0.035, H],
        [0, 0.12, W, 0.03],
      ].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0.03]} castShadow>
          <boxGeometry args={[w, h, 0.05]} />
          {frame}
        </mesh>
      ))}
      {/* wooden sill */}
      <mesh position={[0, -H / 2 - 0.08, 0.09]} castShadow receiveShadow>
        <boxGeometry args={[W + 0.2, 0.04, 0.2]} />
        <meshStandardMaterial color="#c59565" roughness={0.6} />
      </mesh>
      {/* curtain rod with finials, and the two curtains tied back */}
      <mesh position={[0, H / 2 + 0.17, 0.12]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.012, 0.012, W + 0.5, 16]} />
        <meshStandardMaterial color="#2b2b2e" roughness={0.35} metalness={0.7} />
      </mesh>
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * (W / 2 + 0.25), H / 2 + 0.17, 0.12]}>
          <sphereGeometry args={[0.026, 16, 12]} />
          <meshStandardMaterial color="#2b2b2e" roughness={0.35} metalness={0.7} />
        </mesh>
      ))}
      <Curtain side={-1} x={-W / 2 - 0.04} top={H / 2 + 0.16} />
      <Curtain side={1} x={W / 2 + 0.04} top={H / 2 + 0.16} />
      <pointLight ref={winLight} position={[0, 0, 0.8]} color="#7f8fd8" intensity={1} distance={3.5} />
    </group>
  );
}

/** A linen curtain hanging from the rod, gathered by a tie-back near the bottom. `side` −1 left, +1 right. */
function Curtain({ side, x, top }: { side: number; x: number; top: number }) {
  const W = 0.42;
  const H = 1.72;
  const SPAN = x * side + (W / 2 - 0.14) + 0.02; // from the curtain's centre to just past the window's middle
  const mesh = useRef<THREE.Mesh>(null);
  const band = useRef<THREE.Mesh>(null);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const t = useRef(0); // 0 tied back … 1 drawn

  /** Tied-back shape is the base; the drawn-across shape is a morph target, so it can glide between them. */
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(W, H, 64, 40);
    const closed = g.clone();
    const p = g.attributes.position as THREE.BufferAttribute;
    const c = closed.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / W + 0.5; // 0 inner edge … 1 outer edge (before mirroring)
      const v = p.getY(i) / H + 0.5; // 0 bottom … 1 top
      // tied back: the tie-back at 30% height pulls the fabric toward the outer edge
      const tie = Math.exp(-(((v - 0.3) / 0.12) ** 2));
      const gather = 1 - 0.55 * tie - 0.15 * (1 - v) * (v < 0.3 ? 0 : 1);
      const uu = 1 - (1 - u) * gather;
      const folds = Math.sin(u * Math.PI * 9) * (0.022 + 0.02 * tie) + Math.sin(u * Math.PI * 3.3 + v * 2) * 0.008;
      p.setXYZ(i, (uu - 0.5) * W, p.getY(i), folds + 0.02);
      // drawn: spread across to the middle of the window, soft even folds
      const cx = W / 2 - (1 - u) * (SPAN + W / 2);
      const cf = Math.sin(u * Math.PI * 16) * 0.018 + Math.sin(u * Math.PI * 4 + v * 1.5) * 0.006;
      c.setXYZ(i, cx, p.getY(i), cf + 0.02);
    }
    g.computeVertexNormals();
    closed.computeVertexNormals();
    g.morphAttributes.position = [closed.attributes.position];
    g.morphAttributes.normal = [closed.attributes.normal];
    closed.dispose();
    return g;
  }, [SPAN]);

  const weave = useCanvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      g.fillStyle = `rgba(0,0,0,${0.03 + ((y / 3) % 2) * 0.03})`;
      g.fillRect(0, y, w, 1);
    }
  }, [], [6, 12]);

  // the geometry arrives as a prop after the mesh is created, so set up its morph influences now
  useEffect(() => {
    mesh.current?.updateMorphTargets();
  }, [geo]);

  useAnim((_, __, raw) => {
    const s = useStore.getState();
    t.current = THREE.MathUtils.lerp(t.current, s.curtainsClosed ? 1 : 0, s.reducedMotion ? 1 : damp(3.2, raw));
    const k = t.current;
    const m = mesh.current;
    if (m?.morphTargetInfluences) m.morphTargetInfluences[0] = k;
    if (band.current) band.current.scale.setScalar(Math.max(0.001, 1 - k * 1.4));
    rings.current.forEach((r, i) => {
      if (!r) return;
      const open = -W / 2 + 0.03 + (i * (W - 0.06)) / 5;
      const drawn = W / 2 - 0.03 - ((5 - i) * (SPAN + W / 2 - 0.06)) / 5;
      r.position.x = THREE.MathUtils.lerp(open, drawn, k);
    });
  });

  const toggle = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const s = useStore.getState();
    s.set({ curtainsClosed: !s.curtainsClosed });
  };

  // inner edge of the curtain overlaps the window frame; outer edge hangs beside it
  return (
    <group position={[x + side * (W / 2 - 0.14), top - H / 2, 0.1]} scale={[side < 0 ? -1 : 1, 1, 1]}>
      <mesh
        ref={mesh}
        geometry={geo}
        castShadow
        receiveShadow
        onClick={toggle}
        onPointerOver={(e) => {
          e.stopPropagation();
          setCursor(true);
        }}
        onPointerOut={() => setCursor(false)}
      >
        <meshStandardMaterial color="#e6d9c3" map={weave} roughness={1} side={THREE.DoubleSide} />
      </mesh>
      {/* tie-back band (comes off when the curtain is drawn) */}
      <mesh ref={band} position={[W * 0.25, -H / 2 + H * 0.3, 0.035]} rotation={[0, 0, 0.1]}>
        <boxGeometry args={[W * 0.5, 0.03, 0.012]} />
        <meshStandardMaterial color="#b6915e" roughness={0.7} />
      </mesh>
      {/* rings on the rod */}
      {Array.from({ length: 6 }).map((_, i) => (
        <mesh
          key={i}
          ref={(r) => {
            rings.current[i] = r;
          }}
          position={[-W / 2 + 0.03 + (i * (W - 0.06)) / 5, H / 2 + 0.005, 0.02]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[0.016, 0.003, 6, 16]} />
          <meshStandardMaterial color="#2b2b2e" roughness={0.35} metalness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function NeonSign() {
  const draw: Draw = (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `400 250px ${fontVar("neon")}`;
    g.lineJoin = "round";
    g.lineCap = "round";
    const text = profile.name;
    const x = w / 2;
    const y = h / 2 - 10;
    // wide soft halo, the coloured glass tube, then the hot inner core
    g.shadowColor = "#ff2d8a";
    g.shadowBlur = 60;
    g.strokeStyle = "rgba(255,45,138,0.55)";
    g.lineWidth = 22;
    g.strokeText(text, x, y);
    g.shadowBlur = 22;
    g.strokeStyle = "#ff4fa3";
    g.lineWidth = 12;
    g.strokeText(text, x, y);
    g.shadowBlur = 6;
    g.shadowColor = "#ffd0e6";
    g.strokeStyle = "#ffe4f1";
    g.lineWidth = 4;
    g.strokeText(text, x, y);
  };
  const tex = useCanvasTexture(2048, 512, draw);
  // the script face is only used here, so load it explicitly before drawing
  useEffect(() => {
    document.fonts?.load(`250px ${fontVar("neon")}`).then(() => tex.redraw(draw));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const glowLight = useRef<THREE.PointLight>(null);
  // a short, occasional stutter every few seconds — like an old transformer — never strobing
  const flicker = useRef({ next: 3, until: 0, seed: 0 });
  useAnim(({ clock }, d) => {
    if (!mat.current) return;
    const t = clock.elapsedTime;
    let k = 1;
    if (d > 0) {
      const f = flicker.current;
      k = 0.95 + 0.05 * Math.sin(t * 1.3);
      if (t > f.next) {
        f.until = t + 0.35 + Math.random() * 0.25;
        f.next = t + 4 + Math.random() * 5;
        f.seed = Math.random() * 10;
      }
      if (t < f.until) {
        // a few quick dips while the burst lasts
        const n = Math.sin((t + f.seed) * 47) + Math.sin((t + f.seed) * 23);
        if (n > 0.6) k = 0.45;
        else if (n > 0.1) k = 0.8;
      }
    }
    mat.current.color.setScalar(2.6 * k);
    if (glowLight.current) glowLight.current.intensity = 1.6 * k;
  });
  return (
    <group position={[-0.72, 3.0, -ROOM.half + 0.02]} scale={0.88}>
      {/* smoked acrylic backplate on four stand-offs */}
      <RoundedBox args={[2.25, 0.62, 0.012]} radius={0.04} smoothness={3} position={[0, 0, 0.012]}>
        <meshPhysicalMaterial color="#1a1220" roughness={0.15} metalness={0.1} clearcoat={1} transparent opacity={0.82} />
      </RoundedBox>
      {[-1, 1].map((sx) =>
        [-1, 1].map((sy) => (
          <mesh key={`${sx}${sy}`} position={[sx * 1.04, sy * 0.24, 0.022]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.02, 12]} />
            <meshStandardMaterial color="#c9ccd1" roughness={0.25} metalness={0.9} />
          </mesh>
        )),
      )}
      <mesh position={[0, 0, 0.03]} raycast={() => null}>
        <planeGeometry args={[2.2, 0.55]} />
        <meshBasicMaterial ref={mat} map={tex} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <pointLight ref={glowLight} position={[0, 0, 0.35]} color="#ff4fa3" intensity={1.6} distance={2.2} decay={1.6} />
    </group>
  );
}

function Rug() {
  const tex = useCanvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = "#3c4a5a";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(233,228,222,0.35)";
    g.lineWidth = 6;
    g.strokeRect(24, 24, w - 48, h - 48);
    g.strokeStyle = "rgba(233,228,222,0.08)";
    g.lineWidth = 2;
    for (let i = 60; i < w - 60; i += 28) {
      g.beginPath();
      g.moveTo(i, 60);
      g.lineTo(i, h - 60);
      g.stroke();
    }
  });
  return (
    <mesh position={[1.25, 0.006, 0.25]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[3.0, 2.2]} />
      <meshStandardMaterial map={tex} roughness={1} />
    </mesh>
  );
}

function Plant({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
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
    <group position={position} scale={scale}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.18, 0.5, 24]} />
        <meshStandardMaterial color="#ece8e2" roughness={0.55} />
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
