"use client";
import { Canvas } from "@react-three/fiber";
import { SoftShadows, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import { C } from "../scenes/common";
import CameraRig from "./CameraRig";
import RoomShell, { CONTENT_SHIFT } from "./RoomShell";
import AccentLights from "./AccentLights";
import Effects from "./Effects";
import Workstation from "./Workstation";
import CertificateShelves from "./CertificateShelves";
import AboutPortrait from "./AboutPortrait";
import WallClock from "./WallClock";
import SkyAndLight from "./SkyAndLight";
import CareerBoard from "./CareerBoard";
import SkillsRack from "./SkillsRack";
import ProjectsDesk from "./ProjectsDesk";
import { BeanBag, Bed, TallPlant } from "./Furniture";
import Cat, { CatBed } from "./Cat";
import Dustbin from "./Dustbin";
import AnimeShelf from "./AnimeShelf";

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
        gl.toneMapping = THREE.ACESFilmicToneMapping; // used when the effects stack is off (low quality)
        gl.toneMappingExposure = 1.2;
      }}
      onPointerMissed={() => useStore.getState().set({ hovered: null })}
      style={{ position: "fixed", inset: 0 }}
      aria-label="A 3D room: a desk with a PC, a coffee table with project folders, floating certificate shelves, a career board, a server rack, a framed portrait, a wall clock, a desk phone, a bed and a sleeping cat. Each object can be explored; the same objects are reachable from the object list."
    >
      <fog attach="fog" args={[C.void, 30, 90]} />
      {high && <SoftShadows size={22} samples={12} focus={0.6} />}

      <SkyAndLight shadows={high} />

      <CameraRig />

      <RoomShell shadows={high} />
      {/* furniture & interactive objects, authored in 8 m-room coordinates */}
      <group position={CONTENT_SHIFT}>
        <AccentLights />
        <Workstation />
        <ProjectsDesk />
        <CertificateShelves />
        <CareerBoard />
        <SkillsRack />
        <AboutPortrait />
        <WallClock />
        <Bed />
        <CatBed position={[-1.15, 0, 2.6]} />
        <Cat />
        <Dustbin />
        <BeanBag position={[1.55, 0, 1.4]} rotY={0.8} />
        <AnimeShelf />
        <TallPlant position={[2.55, 0, -0.95]} />
      </group>

      {/* drifting dust motes inside the room */}
      {!reduced && <Sparkles count={high ? 50 : 20} scale={[6.2, 3.2, 6.2]} position={[0, 1.8, 0]} size={1.3} speed={0.15} opacity={0.25} color="#ffe2c4" />}

      {high && <Effects />}
    </Canvas>
  );
}
