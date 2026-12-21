"use client";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { useStore } from "@/lib/store";
import { skillGroups, type PanelId } from "@/lib/content";
import { RACK, displayPos, unitY } from "./SkillsRack";
import { CONTENT_SHIFT } from "./RoomShell";
import { shelfView } from "./AnimeShelf";
import { damp, useAnim } from "../scenes/common";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const HOME = { target: V(0, 1.05, 0), dir: V(0.66, 0.5, 0.63).normalize(), dist: 13 };
/** Close-up targets below are in furniture space (see CONTENT_SHIFT); shifted into the room here. */
const SHIFT = new THREE.Vector3(...CONTENT_SHIFT);

/** Where the camera looks for each object, from which direction, and how far away. */
const FOCUS: Record<PanelId, { target: THREE.Vector3; dir: THREE.Vector3; dist: number; centred?: boolean }> = {
  terminal: { target: V(-1.25, 1.2, -3.4), dir: V(0, 0.36, 1), dist: 2.05, centred: true },
  contact: { target: V(-2.207, 0.892, -3.14), dir: V(0.33, 0.3, 0.9), dist: 0.44, centred: true },
  projects: { target: V(0.85, 0.6, -0.4), dir: V(0.15, 1.3, 1), dist: 2.95, centred: true },
  experience: { target: V(0.85, 2.02, -3.94), dir: V(0, 0.04, 1), dist: 2.65, centred: true },
  skills: { target: V(2.0, 1.05, -2.8), dir: V(-0.42, 0.12, 1), dist: 3.9, centred: true },
  education: { target: V(-3.35, 2.15, -0.35), dir: V(1, 0.08, 0.12), dist: 3.1, centred: true },
  about: { target: V(-3.46, 2.02, -2.6), dir: V(1, 0.03, 0.06), dist: 2.0, centred: true },
  figures: shelfView(null),
};

const UP = V(0, 1, 0);

/** Close-up of the wall clock above the PC. */
const CLOCK_VIEW = { target: V(-1.25, 2.3, -3.95), dir: V(0, -0.05, 1), dist: 1.35, centred: true };

/** Looking at a pulled-out rack drawer and the info display beside it. */
function openDrawerView(unit: string) {
  const i = skillGroups.findIndex((g) => g.id === unit);
  const y = unitY(Math.max(0, i));
  const tray = RACK.pos.clone().add(V(0, y, RACK.d / 2 + RACK.pull - 0.35));
  const disp = displayPos(y);
  const target = tray.clone().lerp(disp, 0.42);
  return { target, dir: V(-0.3, 0.9, 1), dist: 2.0, centred: true };
}

/** Looking down at an open project folder held above the coffee table. */
const OPEN_FOLDER = { target: V(0.85, 0.92, -0.37), dir: V(0, 3, 0.75), dist: 2.2, centred: true };

const LIMITS = { minDistance: 5, maxDistance: 18, minPolarAngle: 0.7, maxPolarAngle: 1.38, minAzimuthAngle: 0.08, maxAzimuthAngle: 1.5 };
const RELAXED = { minDistance: 0, maxDistance: Infinity, minPolarAngle: 0, maxPolarAngle: Math.PI, minAzimuthAngle: -Infinity, maxAzimuthAngle: Infinity };

export default function CameraRig() {
  const controls = useRef<OrbitControlsImpl>(null);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const mode = useRef<"intro" | "free" | "focus" | "return">("intro");
  const saved = useRef({ pos: new THREE.Vector3(), target: new THREE.Vector3() });
  const goal = useMemo(() => ({ pos: new THREE.Vector3(), target: new THREE.Vector3() }), []);

  /** Portrait screens need the camera further back to fit the room / object. */
  const fit = () => Math.max(1, 1.05 / camera.aspect);

  const homeGoal = () => {
    goal.target.copy(HOME.target);
    goal.pos.copy(HOME.dir).multiplyScalar(HOME.dist * fit()).add(HOME.target);
  };

  // intro: start far and high, then glide in
  useEffect(() => {
    homeGoal();
    camera.position.copy(goal.pos).sub(HOME.target).multiplyScalar(1.9).add(HOME.target).add(V(0, 4, 0));
    controls.current?.target.copy(HOME.target);
    if (useStore.getState().reducedMotion) camera.position.copy(goal.pos);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () =>
      useStore.subscribe((s, prev) => {
        const on = !!(s.panel || s.clockFocus);
        const was = !!(prev.panel || prev.clockFocus);
        if (s.panel === prev.panel && s.clockFocus === prev.clockFocus) return;
        const c = controls.current;
        if (on && !was) {
          if (mode.current === "free" && c) saved.current = { pos: camera.position.clone(), target: c.target.clone() };
          mode.current = "focus";
        } else if (on) {
          mode.current = "focus";
        } else {
          mode.current = "return";
        }
      }),
    [camera],
  );

  useAnim((_, __, raw) => {
    const c = controls.current;
    if (!c) return;
    const s = useStore.getState();
    const instant = s.reducedMotion;

    if (mode.current === "free") {
      c.enabled = !s.dragging;
      Object.assign(c, LIMITS);
      return;
    }
    // while flying, relax the orbit limits so OrbitControls' own update() doesn't clamp the camera
    c.enabled = false;
    Object.assign(c, RELAXED);

    if (mode.current === "focus" && (s.panel || s.clockFocus)) {
      const f = !s.panel
        ? CLOCK_VIEW
        :
        s.panel === "projects" && s.project
          ? OPEN_FOLDER
          : s.panel === "skills" && s.rackUnit
            ? openDrawerView(s.rackUnit)
            : s.panel === "figures"
              ? shelfView(s.figure)
              : FOCUS[s.panel];
      const dir = f.dir.clone().normalize();
      const dist = f.dist * fit();
      const t = f.target.clone().add(SHIFT);
      if (!f.centred) {
        if (s.isMobile) {
          // bottom sheet covers the lower half: look below the object so it sits up top
          t.addScaledVector(UP, -dist * 0.28);
        } else {
          // side panel covers the right: look right of the object so it sits on the left
          const right = new THREE.Vector3().crossVectors(dir.clone().negate(), UP).normalize();
          t.addScaledVector(right, dist * 0.3);
        }
      }
      goal.target.copy(t);
      goal.pos.copy(t).addScaledVector(dir, dist);
    } else if (mode.current === "return") {
      goal.pos.copy(saved.current.pos);
      goal.target.copy(saved.current.target);
      if (saved.current.pos.lengthSq() === 0) homeGoal();
    } else if (mode.current === "intro") {
      homeGoal();
    }

    const k = instant ? 1 : damp(mode.current === "intro" ? 1.6 : 3.2, raw);
    camera.position.lerp(goal.pos, k);
    c.target.lerp(goal.target, k);
    camera.lookAt(c.target);

    if (mode.current !== "focus" && camera.position.distanceTo(goal.pos) < 0.02) {
      mode.current = "free";
      c.update();
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.5}
      zoomSpeed={0.6}
    />
  );
}
