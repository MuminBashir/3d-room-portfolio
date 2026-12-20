"use client";
import { useRef } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import { useAnim } from "../scenes/common";

/** Bed under the window, headboard against the left wall. */
export function Bed() {
  const L = 2.0; // length along x
  const W = 1.45; // width along z
  const x0 = -4 + 0.04; // headboard side
  const cx = x0 + L / 2;
  const cz = 2.45;
  return (
    <group>
      {/* frame */}
      <RoundedBox args={[L, 0.26, W]} radius={0.03} position={[cx, 0.17, cz]} castShadow receiveShadow>
        <meshStandardMaterial color="#3a2f27" roughness={0.75} />
      </RoundedBox>
      {/* legs */}
      {[
        [x0 + 0.08, cz - W / 2 + 0.08],
        [x0 + 0.08, cz + W / 2 - 0.08],
        [x0 + L - 0.08, cz - W / 2 + 0.08],
        [x0 + L - 0.08, cz + W / 2 - 0.08],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.03, z]}>
          <boxGeometry args={[0.07, 0.06, 0.07]} />
          <meshStandardMaterial color="#2a221c" />
        </mesh>
      ))}
      {/* headboard */}
      <RoundedBox args={[0.08, 0.95, W + 0.06]} radius={0.03} position={[x0 + 0.02, 0.6, cz]} castShadow>
        <meshStandardMaterial color="#3a2f27" roughness={0.7} />
      </RoundedBox>
      {/* mattress */}
      <RoundedBox args={[L - 0.1, 0.2, W - 0.08]} radius={0.06} position={[cx + 0.03, 0.4, cz]} castShadow receiveShadow>
        <meshStandardMaterial color="#e9ece6" roughness={0.95} />
      </RoundedBox>
      {/* duvet over the lower two-thirds */}
      <RoundedBox args={[L * 0.66, 0.07, W - 0.02]} radius={0.03} position={[x0 + L * 0.64, 0.51, cz]} castShadow receiveShadow>
        <meshStandardMaterial color="#2f5d4c" roughness={0.9} />
      </RoundedBox>
      {/* folded throw at the foot */}
      <RoundedBox args={[0.32, 0.05, W - 0.04]} radius={0.02} position={[x0 + L - 0.24, 0.57, cz]} castShadow>
        <meshStandardMaterial color="#c9a25e" roughness={0.95} />
      </RoundedBox>
      {/* pillows */}
      {[-0.33, 0.33].map((dz) => (
        <RoundedBox key={dz} args={[0.32, 0.12, 0.56]} radius={0.06} position={[x0 + 0.26, 0.56, cz + dz]} rotation={[0, 0, 0.12]} castShadow>
          <meshStandardMaterial color="#f4f2ea" roughness={0.95} />
        </RoundedBox>
      ))}
    </group>
  );
}

/** Round pet bed with a curled-up cat, gently breathing. */
export function SleepingCat({ position }: { position: [number, number, number] }) {
  const body = useRef<THREE.Group>(null);
  const ear = useRef<THREE.Mesh>(null);
  const t = useRef(0);

  useAnim(({ clock }, d) => {
    if (body.current && d > 0) {
      const b = Math.sin(clock.elapsedTime * 2.1) * 0.035; // slow breaths
      body.current.scale.set(1 + b * 0.4, 1 + b, 1 + b * 0.4);
    }
    // an occasional sleepy ear twitch
    t.current += d;
    if (ear.current) {
      const ph = t.current % 7;
      ear.current.rotation.z = ph > 6.6 ? Math.sin((ph - 6.6) * 40) * 0.25 : 0;
    }
  });

  const fur = "#d98a43";
  const furDark = "#b46a2c";
  return (
    <group position={position} rotation={[0, 0.6, 0]}>
      {/* pet bed */}
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[0.34, 0.36, 0.08, 32]} />
        <meshStandardMaterial color="#5f7d9c" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.3, 0.075, 16, 40]} />
        <meshStandardMaterial color="#6f8fb0" roughness={0.95} />
      </mesh>

      {/* cat, curled */}
      <group ref={body} position={[0, 0.17, 0]}>
        <mesh scale={[0.19, 0.095, 0.14]} castShadow>
          <sphereGeometry args={[1, 24, 16]} />
          <meshStandardMaterial color={fur} roughness={0.85} />
        </mesh>
        {/* stripes */}
        {[-0.07, 0, 0.07].map((x) => (
          <mesh key={x} position={[x, 0.075, 0]} scale={[0.018, 0.02, 0.1]} raycast={() => null}>
            <sphereGeometry args={[1, 8, 8]} />
            <meshStandardMaterial color={furDark} roughness={0.9} />
          </mesh>
        ))}
      </group>
      {/* head tucked against the body */}
      <group position={[0.16, 0.16, 0.06]} rotation={[0, -0.6, 0]}>
        <mesh scale={[0.075, 0.068, 0.08]} castShadow>
          <sphereGeometry args={[1, 20, 16]} />
          <meshStandardMaterial color={fur} roughness={0.85} />
        </mesh>
        <mesh ref={ear} position={[0.01, 0.065, 0.035]} rotation={[0.3, 0, 0]}>
          <coneGeometry args={[0.025, 0.05, 4]} />
          <meshStandardMaterial color={furDark} roughness={0.85} />
        </mesh>
        <mesh position={[0.01, 0.065, -0.035]} rotation={[-0.3, 0, 0]}>
          <coneGeometry args={[0.025, 0.05, 4]} />
          <meshStandardMaterial color={furDark} roughness={0.85} />
        </mesh>
        {/* closed eyes */}
        {[0.025, -0.025].map((z) => (
          <mesh key={z} position={[0.07, 0.01, z]} rotation={[0, Math.PI / 2, 0]} raycast={() => null}>
            <boxGeometry args={[0.018, 0.003, 0.003]} />
            <meshBasicMaterial color="#3a2a1c" />
          </mesh>
        ))}
      </group>
      {/* tail wrapped around */}
      <mesh position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0.4]} castShadow>
        <torusGeometry args={[0.17, 0.028, 10, 32, Math.PI * 1.1]} />
        <meshStandardMaterial color={furDark} roughness={0.85} />
      </mesh>
    </group>
  );
}
