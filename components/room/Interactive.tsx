"use client";
import { useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import type { PanelId } from "@/lib/content";
import { labelEls } from "@/lib/labels";
import { blip, openPanel } from "@/lib/actions";
import { damp, setCursor, useAnim } from "../scenes/common";

/**
 * Wraps a clickable room object: hover lift, pointer cursor, click to open its
 * panel, and a floating label (a real <button>, so it is keyboard reachable).
 */
export default function Interactive({
  id,
  children,
  labelAt,
  position,
  rotation,
  scale,
  lift = 0.04,
}: {
  id: PanelId;
  children: ReactNode;
  labelAt: [number, number, number];
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  lift?: number;
}) {
  const g = useRef<THREE.Group>(null);
  const anchor = useRef<THREE.Group>(null);
  const v = useMemo(() => new THREE.Vector3(), []);

  useAnim(({ camera, size }, __, raw) => {
    // position this object's DOM label over its 3D anchor
    const el = labelEls.get(id);
    if (el && anchor.current) {
      anchor.current.getWorldPosition(v).project(camera);
      const behind = v.z > 1;
      el.style.transform = `translate3d(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px, 0) translate(-50%, -50%)`;
      el.style.visibility = behind ? "hidden" : "";
    }
    if (!g.current) return;
    const st = useStore.getState();
    const on = st.hovered === id && st.panel !== id; // no lift while you're using the object
    g.current.position.y = THREE.MathUtils.lerp(g.current.position.y, on ? lift : 0, damp(10, raw));
  });

  const enter = () => {
    if (useStore.getState().panel === id) return;
    if (useStore.getState().hovered !== id) blip("hover");
    useStore.getState().set({ hovered: id });
    setCursor(true);
  };
  const leave = () => {
    if (useStore.getState().hovered === id) useStore.getState().set({ hovered: null });
    setCursor(false);
  };

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group
        ref={g}
        onPointerOver={(e) => {
          e.stopPropagation();
          enter();
        }}
        onPointerOut={leave}
        onClick={(e) => {
          e.stopPropagation();
          if (useStore.getState().panel === id) return;
          setCursor(false);
          useStore.getState().set({ hovered: null });
          openPanel(id);
        }}
      >
        {children}
      </group>
      <group ref={anchor} position={labelAt} />
    </group>
  );
}
