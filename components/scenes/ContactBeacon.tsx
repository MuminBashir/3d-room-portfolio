"use client";
import { useRef } from "react";
import * as THREE from "three";
import { PerspectiveCamera } from "@react-three/drei";
import { C, Glow, damp, useAnim } from "./common";

/** Transmission beacon: a mast with a signal ring; a pulse travels outward when the section enters view. */
export default function ContactBeacon() {
  const cam = useRef<THREE.PerspectiveCamera>(null);
  const rings = useRef<THREE.Group>(null);
  const pulse = useRef<THREE.Mesh>(null);
  const head = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Group>(null);
  const born = useRef(-1);

  useAnim(({ clock, pointer }, d, raw) => {
    const t = clock.elapsedTime;
    if (born.current < 0) born.current = t;
    if (rings.current)
      rings.current.children.forEach((r, i) => {
        const k = ((t * 0.25 + i / 4) % 1) * (d > 0 ? 1 : 0.6);
        r.scale.setScalar(0.4 + k * 4);
        ((r as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.35;
      });
    if (pulse.current) {
      // a pulse travels outward when the page opens, then every 8 s
      const since = d > 0 || t - born.current < 3 ? ((t - born.current - 0.5) % 8 + 8) % 8 : 99;
      const k = Math.min(1, since / 2.2);
      pulse.current.visible = since < 2.2;
      pulse.current.scale.setScalar(0.3 + k * 9);
      (pulse.current.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.9;
    }
    if (head.current) head.current.rotation.y += d * 0.8;
    if (halo.current) halo.current.rotation.z += d * 0.3;
    if (cam.current) {
      cam.current.position.lerp(new THREE.Vector3(pointer.x * 0.6, 1.7 + pointer.y * 0.3, 6.5), damp(3, raw));
      cam.current.lookAt(0, 1.35, 0);
    }
  });

  return (
    <>
      <PerspectiveCamera ref={cam} makeDefault fov={42} position={[0, 2.2, 6.5]} />
      <fog attach="fog" args={[C.void, 6, 16]} />
      <ambientLight intensity={0.4} />
      <pointLight position={[0, 2.4, 0]} color={C.signal} intensity={10} distance={6} />
      <gridHelper args={[20, 40, "#1d3a2f", "#12201b"]} />
      {/* ground signal rings */}
      <group ref={rings} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i}>
            <ringGeometry args={[0.5, 0.53, 64]} />
            <meshBasicMaterial color={C.mint} transparent opacity={0.3} toneMapped={false} />
          </mesh>
        ))}
      </group>
      {/* entry pulse */}
      <mesh ref={pulse} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} visible={false}>
        <ringGeometry args={[0.48, 0.52, 96]} />
        <meshBasicMaterial color={C.signal} transparent toneMapped={false} />
      </mesh>
      {/* mast */}
      <mesh position={[0, 1.0, 0]}>
        <cylinderGeometry args={[0.04, 0.12, 2, 12]} />
        <meshStandardMaterial color={C.graphite} metalness={0.8} roughness={0.3} />
      </mesh>
      {[0.5, 1.0, 1.5].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.16 - y * 0.04, 0.012, 8, 24]} />
          <meshStandardMaterial color={C.slate} metalness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.5, 0.6, 0.1, 32]} />
        <meshStandardMaterial color="#18232c" metalness={0.6} roughness={0.4} />
      </mesh>
      {/* emitter head + signal ring */}
      <group position={[0, 2.15, 0]}>
        <mesh ref={head}>
          <octahedronGeometry args={[0.16, 0]} />
          <meshStandardMaterial color="#1f3a1e" emissive={C.signal} emissiveIntensity={1.2} toneMapped={false} />
        </mesh>
        <group ref={halo}>
          <mesh rotation={[Math.PI / 2.4, 0, 0]}>
            <torusGeometry args={[0.45, 0.012, 8, 64]} />
            <meshBasicMaterial color={C.signal} toneMapped={false} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0.5, 0]}>
            <torusGeometry args={[0.62, 0.008, 8, 64]} />
            <meshBasicMaterial color={C.blue} transparent opacity={0.7} />
          </mesh>
        </group>
        <Glow color={C.signal} scale={2.2} opacity={0.45} />
      </group>
    </>
  );
}
