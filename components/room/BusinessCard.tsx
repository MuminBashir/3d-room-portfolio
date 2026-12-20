"use client";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { ThreeEvent } from "@react-three/fiber";
import { profile } from "@/lib/content";
import { useStore } from "@/lib/store";
import { damp, setCursor, useAnim } from "../scenes/common";
import { fontVar, roundRect, useCanvasTexture } from "./textures";
import { useCanvasHits } from "./useCanvasHits";

const W = 0.26;
const H = 0.152;
const PX = { w: 1300, h: 760 };
const HOLD = 0.42; // metres in front of the camera when picked up

const open = (href: string) => window.open(href, href.startsWith("http") ? "_blank" : "_self", "noopener");

/** Business card on the stand next to the phone. Pick it up to read it; its links are clickable. */
export default function BusinessCard({ phone }: { phone: { position: [number, number, number]; rotY: number } }) {
  const card = useRef<THREE.Group>(null);
  const hover = useRef(false);
  const { handlers, clearHits, addHit } = useCanvasHits(PX.w, PX.h, () => {
    const s = useStore.getState();
    return s.panel === "contact" && s.cardPicked;
  });

  // resting pose on the stand, in world space
  const rest = useMemo(() => {
    const parent = new THREE.Object3D();
    parent.position.set(...phone.position);
    parent.rotation.y = phone.rotY;
    const child = new THREE.Object3D();
    child.position.set(0.3, 0.08, 0.02);
    child.rotation.set(-0.35, -0.2, 0);
    parent.add(child);
    parent.updateMatrixWorld(true);
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    child.matrixWorld.decompose(pos, quat, new THREE.Vector3());
    return { pos, quat };
  }, [phone]);
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpDir = useMemo(() => new THREE.Vector3(), []);

  const tex = useCanvasTexture(PX.w, PX.h, (g, w, h) => {
    clearHits();
    g.fillStyle = "#f4f2ec";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#142c25";
    g.fillRect(0, 0, 34, h);
    const x = 100;
    g.fillStyle = "#0b1118";
    g.font = `700 104px ${fontVar("display")}`;
    g.fillText(profile.name, x, 170);
    g.fillStyle = "#56636e";
    g.font = `500 44px ${fontVar("mono")}`;
    g.fillText(profile.role.toUpperCase(), x, 240);

    // contact rows
    const rows: { label: string; value: string; href: string }[] = [
      { label: "EMAIL", value: profile.email, href: `mailto:${profile.email}` },
      ...(profile.showPhone ? [{ label: "PHONE", value: profile.phone, href: `tel:${profile.phone.replace(/\s/g, "")}` }] : []),
    ];
    let y = 360;
    for (const r of rows) {
      g.fillStyle = "#8a98a5";
      g.font = `600 34px ${fontVar("mono")}`;
      g.fillText(r.label, x, y);
      g.fillStyle = "#0b1118";
      g.font = `500 52px ${fontVar("mono")}`;
      g.fillText(r.value, x + 190, y);
      const tw = g.measureText(r.value).width;
      addHit({ x0: x + 180, y0: y - 52, x1: x + 200 + tw, y1: y + 16, run: () => open(r.href) });
      y += 92;
    }

    // social buttons
    const btns = [
      { label: "LinkedIn ↗", href: profile.linkedin },
      { label: "GitHub ↗", href: profile.github },
    ];
    let bx = x;
    const by = h - 150;
    g.font = `600 50px ${fontVar("display")}`;
    for (const b of btns) {
      const tw = g.measureText(b.label).width + 70;
      g.fillStyle = "#142c25";
      roundRect(g, bx, by, tw, 90, 45);
      g.fill();
      g.fillStyle = "#b7e38a";
      g.fillText(b.label, bx + 35, by + 62);
      addHit({ x0: bx, y0: by, x1: bx + tw, y1: by + 90, run: () => open(b.href) });
      bx += tw + 28;
    }
  });

  useAnim(({ camera }, _d, raw) => {
    const s = useStore.getState();
    const picked = s.panel === "contact" && s.cardPicked;
    const c = card.current;
    if (!c) return;
    const k = s.reducedMotion ? 1 : damp(picked ? 7 : 9, raw);
    if (picked) {
      camera.getWorldDirection(tmpDir);
      tmpPos.copy(camera.position).addScaledVector(tmpDir, HOLD);
      c.position.lerp(tmpPos, k);
      c.quaternion.slerp(camera.quaternion, k);
    } else {
      const lift = hover.current && s.panel === "contact" ? 0.01 : 0;
      c.position.lerp(tmpPos.copy(rest.pos).setY(rest.pos.y + lift), k);
      c.quaternion.slerp(rest.quat, k);
    }
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    const s = useStore.getState();
    if (s.panel !== "contact") return; // first click: zoom to the phone
    if (s.cardPicked && handlers.onClick(e)) return; // clicked a link on the card
    e.stopPropagation();
    s.set({ cardPicked: !s.cardPicked });
  };

  return (
    <group ref={card} position={rest.pos} quaternion={rest.quat}>
      <mesh
        onClick={onClick}
        onPointerMove={(e) => {
          const s = useStore.getState();
          if (s.panel !== "contact") return;
          if (s.cardPicked) handlers.onPointerMove(e);
          else setCursor(true);
        }}
        onPointerOver={(e) => {
          if (useStore.getState().panel !== "contact") return;
          e.stopPropagation();
          hover.current = true;
        }}
        onPointerOut={() => {
          hover.current = false;
          setCursor(false);
        }}
        castShadow
      >
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial map={tex} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
