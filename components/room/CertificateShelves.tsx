"use client";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Edges, RoundedBox } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { education, profile } from "@/lib/content";
import { useStore } from "@/lib/store";
import { C, damp, setCursor, useAnim } from "../scenes/common";
import Interactive from "./Interactive";
import { fontVar, useCanvasTexture, wrapText, type Draw } from "./textures";

const SHELF = { x: -4 + 0.16, z: -0.35, len: 1.9 };
/** Where a picked-up certificate is held (in front of the shelves, facing into the room). */
const VIEW = new THREE.Vector3(-2.95, 2.0, -0.35);
const COURSE_COLORS = [C.signal, C.mint, C.blue, C.amber, "#c9a7ff"];

type Cert = { id: string; w: number; h: number; rest: THREE.Vector3; tilt: number; viewScale: number; draw: Draw };

const degree: Draw = (g, w, h) => {
  g.fillStyle = "#f4efe3";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#b08d57";
  g.lineWidth = w * 0.008;
  g.strokeRect(w * 0.025, w * 0.025, w - w * 0.05, h - w * 0.05);
  g.lineWidth = w * 0.002;
  g.strokeRect(w * 0.042, w * 0.042, w - w * 0.084, h - w * 0.084);
  g.textAlign = "center";
  g.fillStyle = "#3d4a55";
  g.font = `600 ${w * 0.035}px ${fontVar("mono")}`;
  g.fillText("UNIVERSITY OF KASHMIR", w / 2, h * 0.2);
  g.fillStyle = "#0b1118";
  g.font = `600 ${w * 0.075}px ${fontVar("display")}`;
  g.fillText("Bachelor of Technology", w / 2, h * 0.38);
  g.font = `500 ${w * 0.05}px ${fontVar("display")}`;
  g.fillText("Electronics", w / 2, h * 0.5);
  g.fillStyle = "#3d4a55";
  g.font = `500 ${w * 0.035}px ${fontVar("mono")}`;
  g.fillText(education.dates, w / 2, h * 0.64);
  g.fillText(profile.fullName, w / 2, h * 0.74);
  g.fillStyle = "#b5432f"; // seal
  g.beginPath();
  g.arc(w * 0.82, h * 0.82, w * 0.05, 0, Math.PI * 2);
  g.fill();
};

const course =
  (title: string, i: number): Draw =>
  (g, w, h) => {
    g.fillStyle = "#eef1ec";
    g.fillRect(0, 0, w, h);
    g.fillStyle = COURSE_COLORS[i];
    g.fillRect(0, 0, w, h * 0.08);
    g.fillStyle = "#3d4a55";
    g.font = `600 ${h * 0.075}px ${fontVar("mono")}`;
    g.fillText(`COURSE 0${i + 1}`, w * 0.08, h * 0.25);
    g.fillStyle = "#0b1118";
    g.font = `600 ${h * 0.12}px ${fontVar("display")}`;
    wrapText(g, title, w * 0.08, h * 0.43, w * 0.84, h * 0.145);
  };

export default function CertificateShelves() {
  const hovered = useStore((s) => s.hovered === "education");
  const certs = useMemo<Cert[]>(
    () => [
      { id: "degree", w: 0.78, h: 0.56, rest: new THREE.Vector3(SHELF.x - 0.04, 2.425, SHELF.z), tilt: -0.12, viewScale: 1.25, draw: degree },
      ...education.coursework.map((c, i) => ({
        id: `course-${i}`,
        w: 0.32,
        h: 0.26,
        rest: new THREE.Vector3(SHELF.x + (i % 2) * 0.03, 1.575, SHELF.z - 0.74 + i * 0.37),
        tilt: -0.1 - (i % 2) * 0.05,
        viewScale: 2.2,
        draw: course(c, i),
      })),
    ],
    [],
  );

  return (
    <Interactive id="education" labelAt={[SHELF.x + 0.1, 3.15, SHELF.z]} lift={0.03}>
      {[1.55, 2.4].map((y) => (
        <group key={y}>
          <RoundedBox args={[0.3, 0.05, SHELF.len]} radius={0.01} position={[SHELF.x, y, SHELF.z]} castShadow receiveShadow>
            <meshStandardMaterial color="#2a2f33" roughness={0.5} metalness={0.3} />
            {hovered && <Edges color={C.signal} />}
          </RoundedBox>
          <mesh position={[SHELF.x + 0.14, y - 0.03, SHELF.z]}>
            <boxGeometry args={[0.005, 0.006, SHELF.len - 0.06]} />
            <meshBasicMaterial color={C.signal} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {certs.map((c) => (
        <Certificate key={c.id} c={c} />
      ))}
    </Interactive>
  );
}

function Certificate({ c }: { c: Cert }) {
  const g = useRef<THREE.Group>(null);
  const hover = useRef(false);
  const tex = useCanvasTexture(Math.round(c.w * 2400), Math.round(c.h * 2400), c.draw);
  const viewPos = useMemo(() => VIEW.clone().add(new THREE.Vector3(0, (-c.h * c.viewScale) / 2, 0)), [c.h, c.viewScale]);
  const restPos = useMemo(() => c.rest.clone(), [c.rest]);

  useAnim((_, __, raw) => {
    const s = useStore.getState();
    const picked = s.panel === "education" && s.cert === c.id;
    const grp = g.current;
    if (!grp) return;
    const k = s.reducedMotion ? 1 : damp(picked ? 5 : 8, raw);
    const lean = !picked && hover.current && s.panel === "education" ? 0.04 : 0;
    grp.position.lerp(picked ? viewPos : restPos.clone().setX(restPos.x + lean), k);
    grp.scale.setScalar(THREE.MathUtils.lerp(grp.scale.x, picked ? c.viewScale : 1, k));
    const tilt = grp.children[0] as THREE.Object3D;
    tilt.rotation.x = THREE.MathUtils.lerp(tilt.rotation.x, picked ? 0 : c.tilt, k);
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    const s = useStore.getState();
    if (s.panel !== "education") return; // first click opens the shelves
    e.stopPropagation();
    s.set({ cert: s.cert === c.id ? null : c.id });
  };

  return (
    <group
      ref={g}
      position={c.rest}
      rotation={[0, Math.PI / 2, 0]}
      onClick={onClick}
      onPointerOver={(e) => {
        if (useStore.getState().panel !== "education") return;
        e.stopPropagation();
        hover.current = true;
        setCursor(true);
      }}
      onPointerOut={() => {
        hover.current = false;
        setCursor(false);
      }}
    >
      <group rotation={[c.tilt, 0, 0]} position={[0, c.h / 2, 0]}>
        <RoundedBox args={[c.w, c.h, 0.025]} radius={0.008} castShadow>
          <meshStandardMaterial color="#1a1f24" metalness={0.5} roughness={0.4} />
        </RoundedBox>
        <mesh position={[0, 0, 0.0135]}>
          <planeGeometry args={[c.w - 0.04, c.h - 0.04]} />
          <meshStandardMaterial map={tex} roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}
