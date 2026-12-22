"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { Edges, RoundedBox } from "@react-three/drei";
import { about, profile } from "@/lib/content";
import { useStore } from "@/lib/store";
import { C, damp, useAnim } from "../scenes/common";
import Interactive from "./Interactive";
import { drawCover, fontVar, getImage, useCanvasTexture, wrapText, type Draw } from "./textures";

const W = 0.62;
const H = 0.8;
const PHOTO = "/portrait.jpg";

/** Framed portrait on the left wall. Open it to take it off the wall; click to flip it and read the back. */
export default function AboutPortrait() {
  const frame = useRef<THREE.Group>(null);
  const hovered = useStore((s) => s.hovered === "about");
  const texRef = useRef<THREE.CanvasTexture & { redraw: (d?: Draw) => void }>(null);

  const drawFront: Draw = (g, w, h) => {
    g.fillStyle = "#f2efe6"; // mat
    g.fillRect(0, 0, w, h);
    const m = 46;
    const img = getImage(PHOTO, () => texRef.current?.redraw(drawFront));
    if (img) drawCover(g, img, m, m, w - m * 2, h - m * 2);
    else {
      g.fillStyle = "#d9dde0";
      g.fillRect(m, m, w - m * 2, h - m * 2);
    }
    signature(g, w - m, h - 17);
  };
  // the signature uses the script face, which only loads when asked for
  useEffect(() => {
    document.fonts?.load(`600 15px ${fontVar("sign")}`).then(() => texRef.current?.redraw(drawFront));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const front = useCanvasTexture(620, 800, drawFront);
  useEffect(() => {
    texRef.current = front;
  }, [front]);

  const back = useCanvasTexture(620, 800, (g, w, h) => {
    g.fillStyle = "#c9b48f"; // kraft backing board
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(0,0,0,0.06)";
    for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 1);
    // card taped to the back
    const x = 48;
    g.fillStyle = "#f6f3e9";
    g.fillRect(x - 14, 84, w - (x - 14) * 2, h - 116);
    g.fillStyle = "rgba(230,161,90,0.6)";
    g.fillRect(w / 2 - 60, 66, 120, 36);
    g.fillStyle = "#0b1118";
    g.font = `700 48px ${fontVar("display")}`;
    g.fillText(profile.name, x + 10, 160);
    g.fillStyle = "#2c6e4e";
    g.font = `600 24px ${fontVar("body")}`;
    g.fillText(profile.role, x + 10, 198);
    g.fillStyle = "#56636e";
    g.font = `500 19px ${fontVar("body")}`;
    g.fillText(profile.location, x + 10, 228);
    g.fillStyle = "rgba(38,49,58,0.18)";
    g.fillRect(x + 10, 248, w - x * 2 - 20, 2);
    g.fillStyle = "#2c6e4e";
    g.font = `600 18px ${fontVar("mono")}`;
    g.fillText("ABOUT", x + 10, 282);
    g.fillStyle = "#26313a";
    g.font = `400 17px ${fontVar("body")}`;
    let y = 314;
    for (const para of about.portrait) y = wrapText(g, para, x + 10, y, w - x * 2 - 20, 24) + 12;
    g.fillStyle = "#3d4a55";
    g.font = `500 19px ${fontVar("mono")}`;
    g.fillText(profile.email, x + 10, h - 56);
  });

  useAnim((_, __, raw) => {
    const s = useStore.getState();
    const open = s.panel === "about";
    const flipped = open && s.aboutFlipped;
    const f = frame.current;
    if (!f) return;
    const k = s.reducedMotion ? 1 : damp(open ? 4.5 : 6, raw);
    f.position.z = THREE.MathUtils.lerp(f.position.z, open ? 0.5 : 0, k); // off the wall, toward you
    f.rotation.y = THREE.MathUtils.lerp(f.rotation.y, flipped ? Math.PI : 0, s.reducedMotion ? 1 : damp(5, raw));
    f.rotation.x = THREE.MathUtils.lerp(f.rotation.x, open ? 0 : -0.03, k);
  });

  const onClick = (e: { stopPropagation: () => void }) => {
    const s = useStore.getState();
    if (s.panel !== "about") return; // first click opens it
    e.stopPropagation();
    s.set({ aboutFlipped: !s.aboutFlipped });
  };

  return (
    <Interactive id="about" position={[-4 + 0.02, 2.05, -2.6]} rotation={[0, Math.PI / 2, 0]} labelAt={[0, 0.58, 0.1]} lift={0.02}>
      <group ref={frame} onClick={onClick}>
        <RoundedBox args={[W + 0.08, H + 0.08, 0.04]} radius={0.012} castShadow>
          <meshStandardMaterial color="#1a1f24" metalness={0.35} roughness={0.45} />
          {hovered && <Edges color={C.signal} />}
        </RoundedBox>
        <mesh position={[0, 0, 0.0205]}>
          <planeGeometry args={[W, H]} />
          <meshStandardMaterial map={front} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, -0.0205]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[W + 0.06, H + 0.06]} />
          <meshBasicMaterial map={back} toneMapped={false} />
        </mesh>
        {/* hanging wire */}
        <mesh position={[0, H / 2 + 0.06, -0.01]} rotation={[0, 0, Math.PI / 2]} raycast={() => null}>
          <torusGeometry args={[0.08, 0.003, 4, 24, Math.PI]} />
          <meshStandardMaterial color="#8a98a5" metalness={0.8} />
        </mesh>
      </group>
    </Interactive>
  );
}

/** A small inscription on the mat, bottom right: 18 · 8 · 1 in Roman numerals, in inscription capitals. */
function signature(g: CanvasRenderingContext2D, right: number, base: number) {
  g.save();
  g.font = `600 15px ${fontVar("sign")}`;
  (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "2px";
  g.textAlign = "right";
  g.textBaseline = "alphabetic";
  g.fillStyle = "rgba(45,52,66,0.75)";
  g.fillText("XVIII·VIII·I", right, base);
  g.restore();
}
