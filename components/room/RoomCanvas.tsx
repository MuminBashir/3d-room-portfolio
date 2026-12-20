"use client";
import { Canvas } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import { C } from "../scenes/common";
import CameraRig from "./CameraRig";
import RoomShell from "./RoomShell";
import Workstation from "./Workstation";
import CertificateShelves from "./CertificateShelves";
import AboutPortrait from "./AboutPortrait";
import WallClock from "./WallClock";
import SkyAndLight from "./SkyAndLight";
import CareerBoard from "./CareerBoard";
import SkillsRack from "./SkillsRack";
import ProjectsDesk from "./ProjectsDesk";
import { Bed, SleepingCat } from "./Furniture";

/** The whole site: one 3D room block with interactive objects. */
export default function RoomCanvas() {
  const quality = useStore((s) => s.resolvedQuality);
  const reduced = useStore((s) => s.reducedMotion);
  const high = quality === "high";

  return (
    <Canvas
      shadows={high}
      dpr={high ? [1, 1.5] : [1, 1]}
      camera={{ fov: 35, near: 0.1, far: 100, position: [16, 14, 16] }}
      gl={{ antialias: high, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.35;
      }}
      onPointerMissed={() => useStore.getState().set({ hovered: null })}
      style={{ position: "fixed", inset: 0 }}
      aria-label="A 3D room: a desk with a PC, a coffee table with project folders, floating certificate shelves, a career board, a server rack, a framed portrait, a wall clock, a desk phone, a bed and a sleeping cat. Each object opens a panel; the same panels are reachable from the object list."
    >
      <fog attach="fog" args={[C.void, 30, 90]} />

      <SkyAndLight shadows={high} />

      <CameraRig />

      <group>
        <RoomShell shadows={high} />
        <Workstation />
        <ProjectsDesk />
        <CertificateShelves />
        <CareerBoard />
        <SkillsRack />
        <AboutPortrait />
        <WallClock />
        <Bed />
        <SleepingCat position={[-1.3, 0, 3.4]} />
      </group>

      {/* drifting dust motes inside the room */}
      {!reduced && <Sparkles count={high ? 70 : 30} scale={[7.5, 3.6, 7.5]} position={[0, 2, 0]} size={1.6} speed={0.18} opacity={0.35} color={C.mint} />}
    </Canvas>
  );
}
