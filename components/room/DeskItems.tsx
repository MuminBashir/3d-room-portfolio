"use client";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { C, Glow, useAnim } from "../scenes/common";
import { fontVar, useCanvasTexture } from "./textures";

/* Ergonomic right-handed mouse (MX Master style). Local -z points at the monitor. */
const M = { halfW: 0.036, halfL: 0.064, h: 0.04 };
/** Height of the shell's top at a point along the mouse (zn: -1 front … 1 back), on its centre line. */
const shellHeight = (zn: number) => Math.sqrt(Math.max(0, 1 - zn * zn)) * M.h * (0.72 + 0.28 * Math.cos((zn - 0.3) * 1.5));

function mouseShell() {
  const g = new THREE.SphereGeometry(1, 64, 40);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    let y = p.getY(i);
    const z = p.getZ(i);
    if (y < 0) y *= 0.06; // flat underside
    const hump = 0.72 + 0.28 * Math.cos((z - 0.3) * 1.5); // highest toward the palm
    const tilt = 1 - 0.34 * Math.max(0, x); // slopes down to the right
    p.setXYZ(i, x * M.halfW * (1 + 0.2 * z), y * M.h * hump * tilt, z * M.halfL);
  }
  g.computeVertexNormals();
  return g;
}

function thumbRest() {
  const g = new THREE.SphereGeometry(1, 40, 24);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    let y = p.getY(i);
    if (y < 0) y *= 0.1;
    p.setXYZ(i, p.getX(i) * 0.021, y * 0.012, p.getZ(i) * 0.047);
  }
  g.computeVertexNormals();
  return g;
}

/** An ergonomic wireless mouse: sculpted graphite shell, thumb rest, steel scroll wheel, side thumb wheel. */
export function Mouse({ position }: { position: [number, number, number] }) {
  const shell = useMemo(() => mouseShell(), []);
  const thumb = useMemo(() => thumbRest(), []);
  const graphite = <meshStandardMaterial color="#3b3e44" roughness={0.55} metalness={0.05} />;
  const dark = <meshStandardMaterial color="#1d1f23" roughness={0.6} />;
  const steel = <meshStandardMaterial color="#c3c7cc" roughness={0.28} metalness={0.95} />;
  const wheelZ = -0.028;
  const wheelTop = shellHeight(wheelZ / M.halfL);
  return (
    <group position={position} rotation={[0, -0.08, 0]}>
      <mesh geometry={shell} castShadow receiveShadow>
        {graphite}
      </mesh>
      <mesh geometry={thumb} position={[-0.034, 0, 0.01]} castShadow>
        {graphite}
      </mesh>
      {/* left / right button split and the wheel well */}
      <mesh position={[0, wheelTop - 0.0015, wheelZ]} rotation={[-0.15, 0, 0]}>
        <boxGeometry args={[0.013, 0.004, 0.03]} />
        {dark}
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.0068, shellHeight(-0.75) - 0.0012, -0.05]} rotation={[-0.55, 0, 0]}>
          <boxGeometry args={[0.0012, 0.002, 0.02]} />
          {dark}
        </mesh>
      ))}
      {/* steel scroll wheel */}
      <mesh position={[0, wheelTop - 0.0025, wheelZ]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.0095, 0.0095, 0.0085, 28]} />
        {steel}
      </mesh>
      {/* mode-shift button behind the wheel */}
      <mesh position={[0, shellHeight(-0.12) + 0.0004, -0.008]} rotation={[-0.08, 0, 0]}>
        <boxGeometry args={[0.006, 0.002, 0.007]} />
        {dark}
      </mesh>
      {/* thumb wheel and back / forward buttons on the left flank */}
      <mesh position={[-0.032, 0.02, -0.004]} rotation={[0, 0, 0.25]}>
        <cylinderGeometry args={[0.0085, 0.0085, 0.005, 24]} />
        <meshStandardMaterial color="#6b6f76" roughness={0.4} metalness={0.5} />
      </mesh>
      {[0.01, 0.024].map((z) => (
        <mesh key={z} position={[-0.034, 0.018, z]} rotation={[0, 0, 0.3]}>
          <boxGeometry args={[0.003, 0.006, 0.012]} />
          <meshStandardMaterial color="#2a2c31" roughness={0.4} />
        </mesh>
      ))}
      {/* gesture button on the thumb rest + battery LEDs */}
      <mesh position={[-0.046, 0.0118, 0.004]} rotation={[0, 0, 0.15]}>
        <boxGeometry args={[0.008, 0.0015, 0.016]} />
        {dark}
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[-0.046, 0.0095, 0.026 + i * 0.0045]}>
          <sphereGeometry args={[0.0011, 8, 6]} />
          <meshBasicMaterial color="#6ee7b7" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Ceramic coffee cup with a graffiti rabbit and "shu" sprayed on it. */
export function CoffeeCup({ position }: { position: [number, number, number] }) {
  const R_TOP = 0.052;
  const R_BOT = 0.045;
  const H = 0.105;
  const steam = useRef<THREE.Group>(null);

  // wraps around the cup; the art sits centred on the side facing you
  const art = useCanvasTexture(1400, 420, (g, w, h) => {
    g.fillStyle = "#f6f4ef";
    g.fillRect(0, 0, w, h);
    const cx = w * 0.5;
    const cy = h * 0.4;
    // spray haze behind the character
    const haze = g.createRadialGradient(cx, cy, 10, cx, cy, 160);
    haze.addColorStop(0, "rgba(110,231,183,0.35)");
    haze.addColorStop(1, "rgba(110,231,183,0)");
    g.fillStyle = haze;
    g.fillRect(cx - 200, cy - 200, 400, 360);

    g.lineJoin = "round";
    g.lineCap = "round";
    const outline = (fill: string) => {
      g.fillStyle = fill;
      g.fill();
      g.lineWidth = 9;
      g.strokeStyle = "#101418";
      g.stroke();
    };
    // ears (long, one flopped)
    g.save();
    g.translate(cx - 34, cy - 60);
    g.rotate(-0.2);
    g.beginPath();
    g.ellipse(0, -62, 22, 70, 0, 0, Math.PI * 2);
    outline("#ffffff");
    g.beginPath();
    g.ellipse(0, -60, 9, 48, 0, 0, Math.PI * 2);
    g.fillStyle = "#f7a8c4";
    g.fill();
    g.restore();
    g.save();
    g.translate(cx + 40, cy - 56);
    g.rotate(0.85);
    g.beginPath();
    g.ellipse(0, -58, 21, 62, 0, 0, Math.PI * 2);
    outline("#ffffff");
    g.beginPath();
    g.ellipse(0, -56, 8, 42, 0, 0, Math.PI * 2);
    g.fillStyle = "#f7a8c4";
    g.fill();
    g.restore();
    // head
    g.beginPath();
    g.ellipse(cx, cy, 82, 70, 0, 0, Math.PI * 2);
    outline("#ffffff");
    // cheeks
    g.fillStyle = "rgba(247,168,196,0.8)";
    [-46, 46].forEach((dx) => {
      g.beginPath();
      g.ellipse(cx + dx, cy + 18, 13, 8, 0, 0, Math.PI * 2);
      g.fill();
    });
    // eyes: one dot, one cheeky X
    g.fillStyle = "#101418";
    g.beginPath();
    g.arc(cx - 26, cy - 6, 9, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 7;
    g.strokeStyle = "#101418";
    g.beginPath();
    g.moveTo(cx + 18, cy - 15);
    g.lineTo(cx + 36, cy + 3);
    g.moveTo(cx + 36, cy - 15);
    g.lineTo(cx + 18, cy + 3);
    g.stroke();
    // nose + mouth
    g.fillStyle = "#e0577e";
    g.beginPath();
    g.moveTo(cx - 8, cy + 14);
    g.lineTo(cx + 8, cy + 14);
    g.lineTo(cx, cy + 24);
    g.closePath();
    g.fill();
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(cx, cy + 24);
    g.quadraticCurveTo(cx - 10, cy + 38, cx - 20, cy + 30);
    g.moveTo(cx, cy + 24);
    g.quadraticCurveTo(cx + 10, cy + 38, cx + 20, cy + 30);
    g.stroke();
    // spray drips
    g.fillStyle = "#101418";
    [[-60, 52, 22], [12, 66, 30], [58, 50, 16]].forEach(([dx, dy, len]) => {
      g.fillRect(cx + dx - 3, cy + dy, 6, len);
      g.beginPath();
      g.arc(cx + dx, cy + dy + len, 5, 0, Math.PI * 2);
      g.fill();
    });

    // "shu" tag underneath
    g.save();
    g.translate(cx, h * 0.86);
    g.rotate(-0.06);
    g.font = `900 92px ${fontVar("display")}`;
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    g.lineWidth = 16;
    g.strokeStyle = "#101418";
    g.strokeText("shu", 0, 0);
    const grad = g.createLinearGradient(-80, -70, 80, 0);
    grad.addColorStop(0, C.mint);
    grad.addColorStop(1, C.blue);
    g.fillStyle = grad;
    g.fillText("shu", 0, 0);
    g.restore();
    // a few spray speckles
    for (let i = 0; i < 60; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 120 + Math.random() * 90;
      g.fillStyle = i % 2 ? "rgba(117,185,242,0.5)" : "rgba(16,20,24,0.35)";
      g.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.6, 3, 3);
    }
  });

  const inner = useMemo(() => {
    const pts = [
      new THREE.Vector2(0, 0.009),
      new THREE.Vector2(R_BOT - 0.012, 0.009),
      new THREE.Vector2(R_BOT - 0.006, 0.014),
      new THREE.Vector2(R_BOT - 0.0048, 0.024),
      new THREE.Vector2(R_TOP - 0.0045, H - 0.001),
    ];
    return new THREE.LatheGeometry(pts, 72);
  }, []);
  const handle = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(R_TOP - 0.003, H * 0.82, 0),
      new THREE.Vector3(R_TOP + 0.02, H * 0.86, 0),
      new THREE.Vector3(R_TOP + 0.036, H * 0.62, 0),
      new THREE.Vector3(R_TOP + 0.03, H * 0.34, 0),
      new THREE.Vector3(R_TOP + 0.01, H * 0.24, 0),
      new THREE.Vector3(R_BOT + 0.001, H * 0.26, 0),
    ]);
    const g = new THREE.TubeGeometry(curve, 48, 0.0062, 14, false);
    g.scale(1, 1, 1.35); // flattened, like a real handle
    return g;
  }, []);
  const latte = useCanvasTexture(256, 256, (g, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    // crema: darker at the rim, golden toward the middle
    const crema = g.createRadialGradient(cx, cy, 10, cx, cy, w / 2);
    crema.addColorStop(0, "#b77a45");
    crema.addColorStop(0.7, "#8a5430");
    crema.addColorStop(1, "#4a2a17");
    g.fillStyle = crema;
    g.fillRect(0, 0, w, h);
    // milk-foam heart with a soft edge
    g.save();
    g.translate(cx, cy + 10);
    g.shadowColor = "rgba(250,240,225,0.9)";
    g.shadowBlur = 10;
    g.fillStyle = "#f6ecdc";
    g.beginPath();
    g.moveTo(0, 46);
    g.bezierCurveTo(-70, 0, -46, -64, 0, -26);
    g.bezierCurveTo(46, -64, 70, 0, 0, 46);
    g.fill();
    g.restore();
    // the pour line through the heart
    g.strokeStyle = "rgba(183,122,69,0.8)";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx, cy - 28);
    g.lineTo(cx, cy + 62);
    g.stroke();
    // a few tiny bubbles at the rim
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * Math.PI * 2;
      const r = w * 0.42 + Math.random() * w * 0.06;
      g.fillStyle = "rgba(230,200,160,0.5)";
      g.beginPath();
      g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.5 + Math.random() * 1.5, 0, Math.PI * 2);
      g.fill();
    }
  });

  useAnim(({ clock }, d) => {
    const s = steam.current;
    if (!s) return;
    s.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.35 + i / s.children.length) % 1;
      c.position.set(Math.sin(t * 6 + i) * 0.008, 0.02 + t * 0.12, 0);
      const spr = c as THREE.Sprite;
      (spr.material as THREE.SpriteMaterial).opacity = d > 0 ? Math.sin(t * Math.PI) * 0.18 : 0.1;
      spr.scale.setScalar(0.04 + t * 0.05);
    });
  });

  return (
    <group position={position}>
      {/* glazed outer wall with the art (rotated so the art faces the room) */}
      <mesh position={[0, H / 2 + 0.002, 0]} rotation={[0, Math.PI - 0.85, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[R_TOP, R_BOT, H - 0.004, 72, 1, true]} />
        <meshPhysicalMaterial map={art} roughness={0.22} clearcoat={1} clearcoatRoughness={0.06} />
      </mesh>
      {/* inner wall and floor, one smooth turned profile */}
      <mesh geometry={inner} castShadow>
        <meshPhysicalMaterial color="#f3efe8" roughness={0.2} clearcoat={1} clearcoatRoughness={0.08} side={THREE.DoubleSide} />
      </mesh>
      {/* rounded rim */}
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R_TOP - 0.0022, 0.0026, 12, 72]} />
        <meshPhysicalMaterial color="#f6f3ee" roughness={0.2} clearcoat={1} clearcoatRoughness={0.06} />
      </mesh>
      {/* unglazed clay foot ring */}
      <mesh position={[0, 0.002, 0]} receiveShadow>
        <cylinderGeometry args={[R_BOT - 0.001, R_BOT - 0.004, 0.004, 48]} />
        <meshStandardMaterial color="#cfc3b2" roughness={0.95} />
      </mesh>
      {/* coffee with latte art, sitting a little below the rim */}
      <mesh position={[0, H - 0.013, 0]} rotation={[-Math.PI / 2, 0, -0.6]}>
        <circleGeometry args={[R_TOP - 0.0045, 48]} />
        <meshPhysicalMaterial map={latte} roughness={0.32} clearcoat={0.4} clearcoatRoughness={0.2} />
      </mesh>
      {/* sculpted D-shaped handle */}
      <mesh geometry={handle} castShadow>
        <meshPhysicalMaterial color="#f6f3ee" roughness={0.2} clearcoat={1} clearcoatRoughness={0.06} />
      </mesh>
      {/* a faint wisp of steam */}
      <group ref={steam} position={[0, H, 0]}>
        {[0, 1, 2].map((i) => (
          <Glow key={i} color="#ffffff" scale={0.05} opacity={0.15} />
        ))}
      </group>
    </group>
  );
}
