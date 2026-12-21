"use client";
import { useEffect, useRef } from "react";
import { RoundedBox } from "@react-three/drei";
import { profile } from "@/lib/content";
import { useStore } from "@/lib/store";
import { blip } from "@/lib/actions";
import { istHours } from "@/lib/time";
import { useAnim } from "../scenes/common";
import { fontVar, roundRect, useCanvasTexture, type Draw } from "./textures";
import { useCanvasHits } from "./useCanvasHits";

/** Phone body and screen (metres) and the screen's canvas size (px). */
const PW = 0.074;
const PH = 0.153;
const SW = 0.068;
const SH = 0.146;
const PX = { w: 560, h: 1202 };
export const PHONE_LEAN = 0.28;

type Screen = "home" | "email" | "phone";

const GITHUB = new Path2D(
  "M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z",
);
const HANDSET = new Path2D(
  "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z",
);

const open = (href: string) => window.open(href, href.startsWith("http") ? "_blank" : "_self", "noopener");

type App = { id: string; label: string; bg: string; icon: (g: CanvasRenderingContext2D, s: number) => void; run: () => void };

function drawEnvelope(g: CanvasRenderingContext2D, s: number) {
  g.strokeStyle = "#fff";
  g.lineWidth = s * 0.07;
  g.lineJoin = "round";
  roundRect(g, -s * 0.34, -s * 0.24, s * 0.68, s * 0.48, s * 0.06);
  g.stroke();
  g.beginPath();
  g.moveTo(-s * 0.32, -s * 0.2);
  g.lineTo(0, s * 0.04);
  g.lineTo(s * 0.32, -s * 0.2);
  g.stroke();
}

function drawHandset(g: CanvasRenderingContext2D, s: number) {
  g.save();
  g.scale(s / 34, s / 34);
  g.translate(-12, -12);
  g.strokeStyle = "#fff";
  g.lineWidth = 2.2;
  g.lineJoin = "round";
  g.stroke(HANDSET);
  g.restore();
}

/** The contact phone, standing on a desk stand. Its home screen has LinkedIn, GitHub, Mail and Phone apps. */
export default function ContactPhone({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  const screen = useRef<Screen>("home");
  const minute = useRef(-1);
  const { handlers, clearHits, addHit } = useCanvasHits(PX.w, PX.h, () => useStore.getState().panel === "contact");

  const go = (s: Screen) => {
    blip("click");
    screen.current = s;
    tex.redraw(draw);
  };

  const apps: App[] = [
    {
      id: "linkedin",
      label: "LinkedIn",
      bg: "#0a66c2",
      icon: (g, s) => {
        g.fillStyle = "#fff";
        g.font = `800 ${s * 0.62}px ${fontVar("body")}`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText("in", 0, s * 0.04);
      },
      run: () => open(profile.linkedin),
    },
    {
      id: "github",
      label: "GitHub",
      bg: "#181717",
      icon: (g, s) => {
        g.save();
        g.scale(s / 26, s / 26);
        g.translate(-8, -8);
        g.fillStyle = "#fff";
        g.fill(GITHUB);
        g.restore();
      },
      run: () => open(profile.github),
    },
    { id: "email", label: "Mail", bg: "#2f7cf6", icon: drawEnvelope, run: () => go("email") },
    ...(profile.showPhone ? [{ id: "phone", label: "Phone", bg: "#30c75a", icon: drawHandset, run: () => go("phone") }] : []),
  ];

  const draw: Draw = (g, w, h) => {
    clearHits();
    // wallpaper
    const bg = g.createLinearGradient(0, 0, w * 0.4, h);
    bg.addColorStop(0, "#1d2b4a");
    bg.addColorStop(0.55, "#3a2a5c");
    bg.addColorStop(1, "#7a3a62");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    const glow = g.createRadialGradient(w * 0.75, h * 0.25, 10, w * 0.75, h * 0.25, w * 0.9);
    glow.addColorStop(0, "rgba(110,231,183,0.25)");
    glow.addColorStop(1, "rgba(110,231,183,0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);

    // status bar
    const t = istHours();
    const hh = Math.floor(t) % 24;
    const mm = Math.floor((t % 1) * 60);
    const time = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
    g.fillStyle = "#fff";
    g.textBaseline = "alphabetic";
    g.textAlign = "left";
    g.font = `600 30px ${fontVar("body")}`;
    g.fillText(time, 44, 62);
    g.textAlign = "right";
    roundRect(g, w - 92, 40, 48, 24, 7);
    g.strokeStyle = "rgba(255,255,255,0.9)";
    g.lineWidth = 2.5;
    g.stroke();
    g.fillRect(w - 88, 44, 34, 16);
    // notch
    g.fillStyle = "#000";
    roundRect(g, w / 2 - 70, 24, 140, 40, 20);
    g.fill();

    const back = () => {
      g.textAlign = "left";
      g.fillStyle = "#cfe0ff";
      g.font = `500 34px ${fontVar("body")}`;
      g.fillText("‹ Back", 40, 140);
      addHit({ x0: 20, y0: 95, x1: 200, y1: 165, run: () => go("home") });
    };

    if (screen.current === "home") {
      g.textAlign = "center";
      g.fillStyle = "#fff";
      g.font = `300 150px ${fontVar("display")}`;
      g.fillText(time, w / 2, 300);
      g.font = `600 40px ${fontVar("display")}`;
      g.fillText(profile.name, w / 2, 390);
      g.fillStyle = "rgba(255,255,255,0.7)";
      g.font = `500 24px ${fontVar("mono")}`;
      g.fillText(profile.role.toUpperCase(), w / 2, 430);

      // app grid
      const s = 150;
      const cols = 2;
      const gapX = 70;
      const rows = Math.ceil(apps.length / cols);
      const x0 = (w - (cols * s + (cols - 1) * gapX)) / 2;
      const y0 = h - 140 - rows * (s + 80);
      apps.forEach((a, i) => {
        const x = x0 + (i % cols) * (s + gapX);
        const y = y0 + Math.floor(i / cols) * (s + 80);
        g.fillStyle = a.bg;
        roundRect(g, x, y, s, s, 36);
        g.fill();
        g.save();
        g.translate(x + s / 2, y + s / 2);
        a.icon(g, s);
        g.restore();
        g.textAlign = "center";
        g.textBaseline = "alphabetic";
        g.fillStyle = "#fff";
        g.font = `500 28px ${fontVar("body")}`;
        g.fillText(a.label, x + s / 2, y + s + 40);
        addHit({ x0: x, y0: y, x1: x + s, y1: y + s + 50, run: a.run });
      });
    } else {
      const isMail = screen.current === "email";
      back();
      // app icon
      const s = 170;
      g.fillStyle = isMail ? "#2f7cf6" : "#30c75a";
      roundRect(g, w / 2 - s / 2, 250, s, s, 42);
      g.fill();
      g.save();
      g.translate(w / 2, 250 + s / 2);
      (isMail ? drawEnvelope : drawHandset)(g, s);
      g.restore();

      g.textAlign = "center";
      g.fillStyle = "rgba(255,255,255,0.65)";
      g.font = `600 26px ${fontVar("mono")}`;
      g.fillText(isMail ? "EMAIL" : "PHONE", w / 2, 520);
      const value = isMail ? profile.email : profile.phone;
      g.fillStyle = "#fff";
      let size = 44;
      g.font = `500 ${size}px ${fontVar("mono")}`;
      while (g.measureText(value).width > w - 70 && size > 20) {
        size -= 2;
        g.font = `500 ${size}px ${fontVar("mono")}`;
      }
      g.fillText(value, w / 2, 585);

      // action button
      const label = isMail ? "Write email" : "Call";
      const href = isMail ? `mailto:${profile.email}` : `tel:${profile.phone.replace(/\s/g, "")}`;
      const bw = 330;
      const by = 680;
      g.fillStyle = isMail ? "#2f7cf6" : "#30c75a";
      roundRect(g, w / 2 - bw / 2, by, bw, 96, 48);
      g.fill();
      g.fillStyle = "#fff";
      g.font = `600 36px ${fontVar("body")}`;
      g.fillText(label, w / 2, by + 60);
      addHit({ x0: w / 2 - bw / 2, y0: by, x1: w / 2 + bw / 2, y1: by + 96, run: () => open(href) });
    }

    // home indicator
    g.fillStyle = "rgba(255,255,255,0.85)";
    roundRect(g, w / 2 - 90, h - 34, 180, 9, 5);
    g.fill();
  };

  const tex = useCanvasTexture(PX.w, PX.h, draw);

  // back to the home screen whenever you leave the phone
  const atPhone = useStore((s) => s.panel === "contact");
  useEffect(() => {
    if (!atPhone && screen.current !== "home") {
      screen.current = "home";
      tex.redraw(draw);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atPhone]);

  // keep the clock current
  useAnim(() => {
    const m = Math.floor(istHours() * 60);
    if (m !== minute.current) {
      minute.current = m;
      tex.redraw(draw);
    }
  });

  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* aluminium stand: base, lip and back support */}
      <RoundedBox args={[0.085, 0.008, 0.085]} radius={0.003} smoothness={2} position={[0, 0.004, -0.01]} castShadow receiveShadow>
        <meshStandardMaterial color="#b8bcc2" roughness={0.3} metalness={0.8} />
      </RoundedBox>
      <mesh position={[0, 0.016, 0.022]} castShadow>
        <boxGeometry args={[0.07, 0.016, 0.008]} />
        <meshStandardMaterial color="#b8bcc2" roughness={0.3} metalness={0.8} />
      </mesh>
      <mesh position={[0, 0.06, -0.035]} rotation={[-PHONE_LEAN, 0, 0]} castShadow>
        <boxGeometry args={[0.05, 0.11, 0.006]} />
        <meshStandardMaterial color="#b8bcc2" roughness={0.3} metalness={0.8} />
      </mesh>

      {/* the phone */}
      <group position={[0, 0.012, 0.012]} rotation={[-PHONE_LEAN, 0, 0]}>
        <RoundedBox args={[PW, PH, 0.008]} radius={0.004} smoothness={3} position={[0, PH / 2, 0]} castShadow>
          <meshStandardMaterial color="#1c1e22" roughness={0.3} metalness={0.6} />
        </RoundedBox>
        <mesh
          position={[0, PH / 2, 0.0041]}
          onClick={(e) => {
            if (useStore.getState().panel !== "contact") return; // first click zooms to the phone
            handlers.onClick(e);
            e.stopPropagation();
          }}
          onPointerMove={handlers.onPointerMove}
        >
          <planeGeometry args={[SW, SH]} />
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
