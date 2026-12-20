"use client";
import { useRef } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import { C, Glow, useAnim } from "../scenes/common";
import { fontVar, useCanvasTexture } from "./textures";

/** A tidy wireless mouse on a small pad. */
export function Mouse({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, -0.12, 0]}>
      {/* pad */}
      <RoundedBox args={[0.22, 0.004, 0.19]} radius={0.002} position={[0, 0.002, 0]} receiveShadow>
        <meshStandardMaterial color="#151b21" roughness={0.95} />
      </RoundedBox>
      {/* body: a smooth, slightly flattened egg */}
      <group position={[0, 0.006, 0.005]}>
        <mesh position={[0, 0.016, 0]} scale={[0.034, 0.02, 0.058]} castShadow>
          <sphereGeometry args={[1, 32, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#e9ecef" roughness={0.35} metalness={0.05} />
        </mesh>
        {/* button seam + scroll wheel */}
        <mesh position={[0, 0.0345, -0.03]} rotation={[-0.35, 0, 0]}>
          <boxGeometry args={[0.0015, 0.001, 0.04]} />
          <meshBasicMaterial color="#9aa4ad" />
        </mesh>
        <mesh position={[0, 0.0352, -0.022]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.0055, 0.0055, 0.004, 16]} />
          <meshStandardMaterial color="#2b343c" roughness={0.4} />
        </mesh>
      </group>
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
      {/* outer wall with the art (rotated so the art faces the room) */}
      <mesh position={[0, H / 2, 0]} rotation={[0, Math.PI - 0.85, 0]} castShadow>
        <cylinderGeometry args={[R_TOP, R_BOT, H, 48, 1, true]} />
        <meshStandardMaterial map={art} roughness={0.35} />
      </mesh>
      {/* inner wall + bottom */}
      <mesh position={[0, H / 2, 0]}>
        <cylinderGeometry args={[R_TOP - 0.004, R_BOT - 0.004, H, 32, 1, true]} />
        <meshStandardMaterial color="#efece6" side={THREE.BackSide} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.003, 0]}>
        <cylinderGeometry args={[R_BOT, R_BOT, 0.006, 32]} />
        <meshStandardMaterial color="#e6e2da" roughness={0.4} />
      </mesh>
      {/* rim */}
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R_TOP - 0.002, 0.0025, 8, 48]} />
        <meshStandardMaterial color="#f6f4ef" roughness={0.35} />
      </mesh>
      {/* coffee */}
      <mesh position={[0, H - 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[R_TOP - 0.005, 32]} />
        <meshStandardMaterial color="#3b2416" roughness={0.25} metalness={0.1} />
      </mesh>
      <mesh position={[0.008, H - 0.0135, -0.006]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.012, 0.02, 24]} />
        <meshStandardMaterial color="#8a5a35" roughness={0.4} transparent opacity={0.7} />
      </mesh>
      {/* handle on the right */}
      <mesh position={[R_TOP + 0.004, H * 0.52, 0]} rotation={[0, 0, -Math.PI * 0.625]}>
        <torusGeometry args={[0.024, 0.0065, 12, 24, Math.PI * 1.25]} />
        <meshStandardMaterial color="#f6f4ef" roughness={0.35} />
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
