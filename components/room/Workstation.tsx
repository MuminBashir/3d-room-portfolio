"use client";
import { useRef } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import { C, Glow, damp, setCursor, useAnim } from "../scenes/common";
import { useStore } from "@/lib/store";
import Interactive from "./Interactive";
import { Keyboard3D, Monitor } from "./Computer";
import { CoffeeCup, Mouse } from "./DeskItems";
import BusinessCard from "./BusinessCard";

const DESK = { x: -1.25, y: 0.78, z: -3.4, w: 2.8, d: 1.0 };

export default function Workstation() {
  return (
    <group>
      <Desk />
      <Chair />
      <DeskLamp />
      <CoffeeCup position={[-0.25, DESK.y + 0.03, -3.12]} />
      <Interactive id="terminal" labelAt={[DESK.x + 0.95, 1.5, -3.6]}>
        <Monitor deskY={DESK.y} />
        <Keyboard3D deskY={DESK.y} />
        <Mouse position={[-0.7, DESK.y + 0.03, -3.1]} />
        <Tower />
      </Interactive>
      <Interactive id="contact" labelAt={[-2.2, 1.3, -3.05]} lift={0.03}>
        <DeskPhone />
        <BusinessCard phone={{ position: [-2.05, DESK.y + 0.03, -3.05], rotY: 0.35 }} />
      </Interactive>
    </group>
  );
}

function Desk() {
  return (
    <group>
      <RoundedBox args={[DESK.w, 0.06, DESK.d]} radius={0.02} position={[DESK.x, DESK.y, DESK.z]} castShadow receiveShadow>
        <meshStandardMaterial color="#2a2f33" roughness={0.55} metalness={0.2} />
      </RoundedBox>
      {/* front edge LED */}
      <mesh position={[DESK.x, DESK.y - 0.02, DESK.z + DESK.d / 2 + 0.002]}>
        <boxGeometry args={[DESK.w - 0.1, 0.008, 0.004]} />
        <meshBasicMaterial color={C.mint} toneMapped={false} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[DESK.x + s * (DESK.w / 2 - 0.08), DESK.y / 2, DESK.z]} castShadow>
          <boxGeometry args={[0.06, DESK.y - 0.03, DESK.d - 0.1]} />
          <meshStandardMaterial color="#1d2328" metalness={0.6} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[DESK.x, DESK.y - 0.25, DESK.z - DESK.d / 2 + 0.06]}>
        <boxGeometry args={[DESK.w - 0.22, 0.4, 0.03]} />
        <meshStandardMaterial color="#1d2328" />
      </mesh>
    </group>
  );
}

function Tower() {
  const strip = useRef<THREE.MeshBasicMaterial>(null);
  useAnim(({ clock }, d) => {
    if (strip.current) strip.current.color.setHSL(d > 0 ? 0.42 + 0.05 * Math.sin(clock.elapsedTime * 0.8) : 0.42, 0.7, 0.6);
  });
  return (
    <group position={[0.42, 0, -3.35]}>
      <RoundedBox args={[0.26, 0.66, 0.56]} radius={0.025} position={[0, 0.34, 0]} castShadow>
        <meshStandardMaterial color="#141a20" metalness={0.6} roughness={0.35} />
      </RoundedBox>
      {/* glass side with glow */}
      <mesh position={[-0.132, 0.36, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.46, 0.52]} />
        <meshStandardMaterial color="#0b2a22" emissive={C.mint} emissiveIntensity={0.35} transparent opacity={0.85} />
      </mesh>
      <mesh position={[0, 0.58, 0.282]}>
        <boxGeometry args={[0.18, 0.01, 0.004]} />
        <meshBasicMaterial ref={strip} color={C.mint} toneMapped={false} />
      </mesh>
      <mesh position={[0.06, 0.52, 0.282]}>
        <circleGeometry args={[0.014, 16]} />
        <meshBasicMaterial color={C.signal} toneMapped={false} />
      </mesh>
      <Glow color={C.mint} scale={0.9} opacity={0.25} position={[-0.2, 0.36, 0]} />
    </group>
  );
}

function Chair() {
  return (
    <group position={[DESK.x, 0, -2.5]} rotation={[0, 0.25, 0]}>
      {/* base star */}
      {Array.from({ length: 5 }).map((_, i) => (
        <mesh key={i} position={[Math.cos((i / 5) * Math.PI * 2) * 0.2, 0.06, Math.sin((i / 5) * Math.PI * 2) * 0.2]} rotation={[0, -(i / 5) * Math.PI * 2, 0]}>
          <boxGeometry args={[0.4, 0.03, 0.04]} />
          <meshStandardMaterial color="#1b2127" metalness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.4, 10]} />
        <meshStandardMaterial color="#3a444d" metalness={0.8} />
      </mesh>
      <RoundedBox args={[0.55, 0.09, 0.52]} radius={0.04} position={[0, 0.5, 0]} castShadow>
        <meshStandardMaterial color="#1e2a26" roughness={0.8} />
      </RoundedBox>
      <RoundedBox args={[0.52, 0.66, 0.08]} radius={0.05} position={[0, 0.88, 0.25]} rotation={[0.12, 0, 0]} castShadow>
        <meshStandardMaterial color="#1e2a26" roughness={0.8} />
      </RoundedBox>
      <mesh position={[0, 0.88, 0.295]} rotation={[0.12, 0, 0]}>
        <boxGeometry args={[0.04, 0.5, 0.005]} />
        <meshBasicMaterial color={C.signal} toneMapped={false} />
      </mesh>
    </group>
  );
}

function DeskLamp() {
  const on = useStore((s) => s.deskLamp);
  const lever = useRef<THREE.Mesh>(null);
  const level = useRef(1);
  const glow = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const bulb = useRef<THREE.MeshBasicMaterial>(null);

  useAnim((_, __, raw) => {
    const s = useStore.getState();
    level.current = THREE.MathUtils.lerp(level.current, s.deskLamp ? 1 : 0, s.reducedMotion ? 1 : damp(12, raw));
    const l = level.current;
    if (light.current) light.current.intensity = l * 2.2;
    if (glow.current) glow.current.visible = l > 0.05;
    if (bulb.current) bulb.current.color.setRGB(0.25 + l * 0.75, 0.22 + l * 0.6, 0.18 + l * 0.35);
    if (lever.current) lever.current.rotation.x = THREE.MathUtils.lerp(lever.current.rotation.x, s.deskLamp ? -0.45 : 0.45, damp(20, raw));
  });

  return (
    <group position={[-2.45, DESK.y + 0.03, -3.65]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.09, 0.1, 0.03, 20]} />
        <meshStandardMaterial color="#20272e" metalness={0.7} />
      </mesh>
      {/* toggle switch on the base */}
      <group
        position={[0.0, 0.02, 0.075]}
        onClick={(e) => {
          e.stopPropagation();
          useStore.getState().set({ deskLamp: !useStore.getState().deskLamp });
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setCursor(true);
        }}
        onPointerOut={() => setCursor(false)}
      >
        <mesh>
          <boxGeometry args={[0.04, 0.012, 0.03]} />
          <meshStandardMaterial color="#12171c" metalness={0.5} />
        </mesh>
        <mesh ref={lever} position={[0, 0.012, 0]}>
          <boxGeometry args={[0.012, 0.022, 0.008]} />
          <meshStandardMaterial color={on ? C.signal : "#6b7884"} emissive={on ? C.signal : "#000"} emissiveIntensity={on ? 0.6 : 0} />
        </mesh>
        <mesh position={[0, 0.01, 0]}>
          <boxGeometry args={[0.07, 0.05, 0.06]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
      <mesh position={[0.05, 0.25, 0.05]} rotation={[0.35, 0, -0.2]}>
        <cylinderGeometry args={[0.012, 0.012, 0.5, 8]} />
        <meshStandardMaterial color="#3a444d" metalness={0.8} />
      </mesh>
      <mesh position={[0.12, 0.5, 0.17]} rotation={[0.9, 0, 0]}>
        <coneGeometry args={[0.09, 0.14, 20, 1, true]} />
        <meshStandardMaterial color="#2a3138" side={THREE.DoubleSide} metalness={0.6} />
      </mesh>
      <mesh position={[0.12, 0.465, 0.205]}>
        <sphereGeometry args={[0.025, 12, 12]} />
        <meshBasicMaterial ref={bulb} color="#fff1cc" toneMapped={false} />
      </mesh>
      <group ref={glow}>
        <Glow color={C.amber} scale={0.5} opacity={0.6} position={[0.12, 0.46, 0.21]} />
      </group>
      <pointLight ref={light} position={[0.12, 0.42, 0.25]} color="#ffc98a" intensity={on ? 2.2 : 0} distance={2.2} />
    </group>
  );
}

function DeskPhone() {
  return (
    <group position={[-2.05, DESK.y + 0.03, -3.05]} rotation={[0, 0.35, 0]}>
      {/* phone base */}
      <RoundedBox args={[0.3, 0.07, 0.22]} radius={0.025} position={[0, 0.035, 0]} castShadow>
        <meshStandardMaterial color="#1b2329" roughness={0.45} metalness={0.3} />
      </RoundedBox>
      {/* handset */}
      <RoundedBox args={[0.3, 0.05, 0.07]} radius={0.025} position={[0, 0.1, -0.05]} castShadow>
        <meshStandardMaterial color="#232d35" roughness={0.45} />
      </RoundedBox>
      {/* keypad glow */}
      <mesh position={[0, 0.071, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.16, 0.08]} />
        <meshBasicMaterial color={C.signal} transparent opacity={0.55} toneMapped={false} />
      </mesh>
      {/* card stand */}
      <mesh position={[0.3, 0.01, 0.06]}>
        <boxGeometry args={[0.2, 0.02, 0.06]} />
        <meshStandardMaterial color="#20272e" />
      </mesh>
    </group>
  );
}
