"use client";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Edges, RoundedBox } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { projects, type Project } from "@/lib/content";
import { useStore } from "@/lib/store";
import { blip, showTech } from "@/lib/actions";
import { C, damp, setCursor, useAnim } from "../scenes/common";
import Interactive from "./Interactive";
import { drawCover, fontVar, getImage, roundRect, useCanvasTexture, wrapText, type Draw } from "./textures";

/** Table centre in world space — the camera rig frames open folders from this. */
export const TABLE = { x: 0.85, z: -0.45, top: 0.48, scale: 1.2 };

const FOLDER_COLORS = ["#c9a25e", "#5f8fb8", "#5d9b7a"];
const FW = 0.46; // folder width (m)
const FD = 0.36; // folder depth (m)
const PAGE_PX = { w: 1180, h: 924 }; // page texture size (same aspect as the folder)
const OPEN = { pos: new THREE.Vector3(0.23 * 1.55, 0.28, 0.06), scale: 1.55 }; // open pose, relative to the table top

type Hit = { x0: number; y0: number; x1: number; y1: number; run: () => void };

function openProject(id: string | null) {
  blip(id ? "open" : "click");
  useStore.getState().set({ project: id });
}

/** Clickable areas drawn on a canvas page → pointer handlers that hit-test the page UV. */
function usePageHits() {
  const hits = useRef<Hit[]>([]);
  const handlers = useMemo(() => {
    const find = (uv?: THREE.Vector2) => {
      if (useStore.getState().panel !== "projects" || !uv) return undefined;
      const x = uv.x * PAGE_PX.w;
      const y = (1 - uv.y) * PAGE_PX.h;
      return hits.current.find((r) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1);
    };
    return {
      onClick: (e: ThreeEvent<MouseEvent>) => {
        const h = find(e.uv);
        if (h) {
          e.stopPropagation();
          h.run();
        }
      },
      onPointerMove: (e: ThreeEvent<PointerEvent>) => {
        if (useStore.getState().panel === "projects") setCursor(!!find(e.uv));
      },
    };
  }, []);
  const clearHits = () => {
    hits.current = [];
  };
  const addHit = (h: Hit) => {
    hits.current.push(h);
  };
  return { handlers, clearHits, addHit };
}

/* ───────────── the desk ───────────── */

export default function ProjectsDesk() {
  const hovered = useStore((s) => s.hovered === "projects");
  return (
    <Interactive id="projects" position={[TABLE.x, 0, TABLE.z]} scale={TABLE.scale} labelAt={[0, 1.0, 0]} lift={0.05}>
      <RoundedBox args={[1.7, 0.06, 1.0]} radius={0.02} position={[0, 0.45, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#f1ede7" roughness={0.45} />
        {hovered && <Edges color={C.amber} />}
      </RoundedBox>
      {[
        [-0.75, -0.42],
        [0.75, -0.42],
        [-0.75, 0.42],
        [0.75, 0.42],
      ].map(([x, z], k) => (
        <mesh key={k} position={[x, 0.21, z]} castShadow>
          <boxGeometry args={[0.05, 0.42, 0.05]} />
          <meshStandardMaterial color="#a8724a" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 0.418, 0.5]}>
        <boxGeometry args={[1.62, 0.006, 0.004]} />
        <meshBasicMaterial color={C.amber} toneMapped={false} transparent opacity={0.7} />
      </mesh>

      <IndexCard />
      <ProjectFolder i={0} rest={[-0.17, 0.04]} restRot={0.16} />
      <ProjectFolder i={1} rest={[0.24, -0.06]} restRot={-0.06} />
      <ProjectFolder i={2} rest={[0.6, 0.1]} restRot={-0.26} />
    </Interactive>
  );
}

/* ───────────── index card ───────────── */

function IndexCard() {
  const { handlers, clearHits, addHit } = usePageHits();
  const sel = useStore((s) => s.project);
  const draw: Draw = (g, w, h) => {
    clearHits();
    g.fillStyle = "#f2efe6";
    g.fillRect(0, 0, w, h);
    for (let y = 150; y < h; y += 56) {
      g.fillStyle = "rgba(117,185,242,0.35)";
      g.fillRect(0, y, w, 2);
    }
    g.fillStyle = "rgba(192,57,43,0.5)";
    g.fillRect(90, 0, 3, h);
    g.fillStyle = "#3d4a55";
    g.font = `600 30px ${fontVar("mono")}`;
    g.fillText("PROJECT INDEX", 120, 80);
    g.fillStyle = "#8a98a5";
    g.font = `500 22px ${fontVar("mono")}`;
    g.fillText("tap a line to open the folder", 120, 118);
    projects.forEach((p, i) => {
      const y = 190 + i * 168;
      const on = sel === p.id;
      if (on) {
        g.fillStyle = "rgba(183,227,138,0.35)";
        g.fillRect(100, y - 40, w - 130, 150);
      }
      g.fillStyle = FOLDER_COLORS[i];
      g.fillRect(104, y - 30, 12, 120);
      g.fillStyle = "#0b1118";
      g.font = `600 30px ${fontVar("mono")}`;
      g.fillText(p.index, 136, y);
      g.font = `600 32px ${fontVar("display")}`;
      wrapText(g, p.title, 196, y, w - 240, 38);
      g.fillStyle = "#2c6e4e";
      g.font = `600 22px ${fontVar("mono")}`;
      g.fillText("open →", 196, y + 92);
      addHit({ x0: 100, y0: y - 40, x1: w - 30, y1: y + 110, run: () => openProject(p.id) });
    });
  };
  const tex = useCanvasTexture(720, 760, draw, [sel]);
  return (
    <group position={[-0.62, 0.484, 0.12]} rotation={[0, 0.08, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} {...handlers} castShadow>
        <planeGeometry args={[0.36, 0.38]} />
        <meshStandardMaterial map={tex} roughness={0.9} />
      </mesh>
      {/* paperclip */}
      <mesh position={[-0.1, 0.004, -0.19]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.018, 0.003, 6, 20]} />
        <meshStandardMaterial color="#b8c2cc" metalness={0.9} roughness={0.2} />
      </mesh>
    </group>
  );
}
/* ───────────── a project folder ───────────── */

function ProjectFolder({ i, rest, restRot }: { i: number; rest: [number, number]; restRot: number }) {
  const p = projects[i];
  const root = useRef<THREE.Group>(null);
  const cover = useRef<THREE.Group>(null);
  const isOpen = useStore((s) => s.panel === "projects" && s.project === p.id);
  const active = useStore((s) => s.panel === "projects");
  const hover = useRef(false);

  const restPos = useMemo(() => new THREE.Vector3(rest[0], 0.488 + i * 0.012, rest[1]), [rest, i]);
  const openPos = useMemo(() => new THREE.Vector3(0, 0.488, 0).add(OPEN.pos), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useAnim((_, __, raw) => {
    const s = useStore.getState();
    const open = s.panel === "projects" && s.project === p.id;
    const g = root.current;
    if (!g) return;
    const k = s.reducedMotion ? 1 : damp(open ? 5 : 6, raw);
    const lift = !open && hover.current && s.panel === "projects" ? 0.03 : 0;
    g.position.lerp(open ? openPos : tmp.copy(restPos).setY(restPos.y + lift), k);
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, open ? 0 : restRot, k);
    const sc = THREE.MathUtils.lerp(g.scale.x, open ? OPEN.scale : 1, k);
    g.scale.setScalar(sc);
    if (cover.current) {
      // the front cover hinges open on the folder's left edge
      const target = open ? Math.PI * 0.995 : 0;
      cover.current.rotation.z = THREE.MathUtils.lerp(cover.current.rotation.z, target, s.reducedMotion ? 1 : damp(open ? 3.2 : 7, raw));
    }
  });

  const onFolderClick = (e: ThreeEvent<MouseEvent>) => {
    if (useStore.getState().panel !== "projects") return; // first click: the table opens
    e.stopPropagation();
    if (!isOpen) openProject(p.id);
  };

  return (
    <group
      ref={root}
      position={restPos}
      rotation={[0, restRot, 0]}
      onClick={onFolderClick}
      onPointerOver={(e) => {
        if (!active) return;
        e.stopPropagation();
        hover.current = true;
        if (!isOpen) setCursor(true);
      }}
      onPointerOut={() => {
        hover.current = false;
        setCursor(false);
      }}
    >
      {/* back cover + tab */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[FW, 0.01, FD]} />
        <meshStandardMaterial color={FOLDER_COLORS[i]} roughness={0.85} />
      </mesh>
      <mesh position={[-0.12, 0, -FD / 2 - 0.02]}>
        <boxGeometry args={[0.14, 0.01, 0.04]} />
        <meshStandardMaterial color={FOLDER_COLORS[i]} roughness={0.85} />
      </mesh>
      {/* right page: photos + links (the top sheet inside) */}
      <RightPage p={p} i={i} />
      {/* front cover, hinged on the left edge */}
      <group ref={cover} position={[-FW / 2, 0.012, 0]}>
        <group position={[FW / 2, 0, 0]}>
          <mesh castShadow>
            <boxGeometry args={[FW, 0.006, FD]} />
            <meshStandardMaterial color={FOLDER_COLORS[i]} roughness={0.85} />
          </mesh>
          <CoverFront p={p} i={i} />
          <LeftPage p={p} />
        </group>
      </group>
    </group>
  );
}

/* outside of the front cover: label */
function CoverFront({ p, i }: { p: Project; i: number }) {
  const tex = useCanvasTexture(512, 400, (g, w, h) => {
    g.fillStyle = FOLDER_COLORS[i];
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#f2f4f0";
    roundRect(g, 40, 60, w - 80, h - 120, 10);
    g.fill();
    g.fillStyle = "#3d4a55";
    g.font = `600 26px ${fontVar("mono")}`;
    g.fillText(`PROJECT ${p.index}`, 66, 110);
    g.fillStyle = "#0b1118";
    g.font = `600 36px ${fontVar("display")}`;
    wrapText(g, p.title, 66, 162, w - 132, 44);
    g.fillStyle = "#b5432f";
    g.font = `600 22px ${fontVar("mono")}`;
    g.fillText("CLICK TO OPEN", 66, h - 82);
  });
  return (
    <mesh position={[0, 0.0035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[FW, FD]} />
      <meshStandardMaterial map={tex} roughness={0.8} />
    </mesh>
  );
}

/* inside of the front cover (shown on the left once open): details + skills used */
function LeftPage({ p }: { p: Project }) {
  const { handlers, clearHits, addHit } = usePageHits();
  const draw: Draw = (g, w, h) => {
    clearHits();
    g.fillStyle = "#f4f2ea";
    g.fillRect(0, 0, w, h);
    const x = 64;
    g.fillStyle = "#8a6d3b";
    g.font = `600 30px ${fontVar("mono")}`;
    g.fillText(`PROJECT ${p.index}`, x, 78);
    g.fillStyle = "#0b1118";
    g.font = `700 58px ${fontVar("display")}`;
    let y = wrapText(g, p.title, x, 148, w - 128, 64) + 10;

    const label = (t: string) => {
      g.fillStyle = "#6b7884";
      g.font = `600 24px ${fontVar("mono")}`;
      g.fillText(t.toUpperCase(), x, y);
      y += 40;
    };
    label("Overview");
    g.fillStyle = "#26313a";
    g.font = `400 33px ${fontVar("body")}`;
    y = wrapText(g, p.context, x, y, w - 128, 42) + 10;

    label("What I did");
    g.fillStyle = "#26313a";
    g.font = `400 33px ${fontVar("body")}`;
    y = wrapText(g, p.contribution, x, y, w - 128, 42) + 10;

    label("Architecture");
    g.font = `500 24px ${fontVar("mono")}`;
    let ax = x;
    p.architecture.forEach((a, k) => {
      const tw = g.measureText(a).width + 20;
      if (ax + tw > w - 64) {
        ax = x;
        y += 48;
      }
      g.fillStyle = "#e3eee6";
      roundRect(g, ax, y - 28, tw, 38, 6);
      g.fill();
      g.fillStyle = "#2c6e4e";
      g.fillText(a, ax + 10, y - 2);
      ax += tw + (k < p.architecture.length - 1 ? 26 : 0);
      if (k < p.architecture.length - 1 && ax < w - 64) {
        g.fillStyle = "#8a98a5";
        g.fillText("→", ax - 22, y - 2);
      }
    });
    y += 62;

    label("Skills used — tap one");
    g.font = `600 27px ${fontVar("mono")}`;
    let tx = x;
    for (const t of p.tech) {
      const tw = g.measureText(t).width + 28;
      if (tx + tw > w - 64) {
        tx = x;
        y += 56;
      }
      g.fillStyle = "#142c25";
      roundRect(g, tx, y - 32, tw, 46, 23);
      g.fill();
      g.fillStyle = C.signal;
      g.fillText(t, tx + 14, y - 2);
      const box = { x0: tx, y0: y - 28, x1: tx + tw, y1: y + 10 };
      addHit({ ...box, run: () => showTech(t) });
      tx += tw + 10;
    }
  };
  const tex = useCanvasTexture(PAGE_PX.w, PAGE_PX.h, draw);
  // faces down while closed; after the cover flips it faces up and reads upright
  return (
    <mesh position={[0, -0.0035, 0]} rotation={[Math.PI / 2, 0, Math.PI]} {...handlers}>
      <planeGeometry args={[FW, FD]} />
      <meshBasicMaterial map={tex} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

/* the top sheet inside: photos, links, evidence + index navigation */
function RightPage({ p, i }: { p: Project; i: number }) {
  const { handlers, clearHits, addHit } = usePageHits();
  const texRef = useRef<ReturnType<typeof useCanvasTexture> | null>(null);
  const draw: Draw = (g, w, h) => {
    clearHits();
    g.fillStyle = "#fbfaf5";
    g.fillRect(0, 0, w, h);
    const x = 56;
    // photos, pinned like polaroids
    const ph = { w: (w - x * 2 - 40) / 2, h: 300 };
    p.images.forEach((im, k) => {
      const px = x + k * (ph.w + 40);
      const py = 52 + (k % 2) * 18;
      g.save();
      g.translate(px + ph.w / 2, py + ph.h / 2);
      g.rotate((k ? 1 : -1) * 0.025);
      g.translate(-ph.w / 2, -ph.h / 2);
      g.fillStyle = "rgba(0,0,0,0.18)";
      g.fillRect(6, 8, ph.w + 24, ph.h + 74);
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, ph.w + 24, ph.h + 74);
      const img = getImage(im.src, () => texRef.current?.redraw(draw));
      if (img) drawCover(g, img, 12, 12, ph.w, ph.h);
      else {
        g.fillStyle = "#dfe4e8";
        g.fillRect(12, 12, ph.w, ph.h);
        g.fillStyle = "#8a98a5";
        g.font = `500 22px ${fontVar("mono")}`;
        g.fillText("loading image…", 40, ph.h / 2 + 12);
      }
      g.fillStyle = "#3d4a55";
      g.font = `500 24px ${fontVar("mono")}`;
      g.fillText(im.caption, 18, ph.h + 52);
      g.restore();
      // tape
      g.fillStyle = "rgba(230,161,90,0.55)";
      g.fillRect(px + ph.w / 2 - 40, py - 14, 80, 26);
    });

    let y = 52 + ph.h + 130;
    g.fillStyle = "#6b7884";
    g.font = `600 24px ${fontVar("mono")}`;
    g.fillText("LINKS", x, y);
    y += 22;
    let lx = x;
    for (const l of p.links) {
      g.font = `600 30px ${fontVar("display")}`;
      const tw = g.measureText(`${l.label}  ↗`).width + 44;
      g.fillStyle = "#0b1118";
      roundRect(g, lx, y, tw, 60, 30);
      g.fill();
      g.fillStyle = C.signal;
      g.fillText(`${l.label}  ↗`, lx + 22, y + 40);
      addHit({ x0: lx, y0: y, x1: lx + tw, y1: y + 60, run: () => window.open(l.href, "_blank", "noopener") });
      lx += tw + 16;
    }
    g.fillStyle = "#b5432f";
    g.font = `500 20px ${fontVar("mono")}`;
    g.fillText("dummy links for now", lx + 8, y + 38);
    y += 100;

    g.fillStyle = "#6b7884";
    g.font = `600 24px ${fontVar("mono")}`;
    g.fillText("EVIDENCE & DISCLOSURE", x, y);
    y += 36;
    g.fillStyle = "#3d4a55";
    g.font = `400 25px ${fontVar("body")}`;
    y = wrapText(g, `${p.evidence} ${p.disclosure}`, x, y, w - x * 2, 32);

    // footer navigation
    const fy = h - 70;
    g.fillStyle = "rgba(0,0,0,0.08)";
    g.fillRect(0, fy - 24, w, 2);
    g.font = `600 27px ${fontVar("mono")}`;
    const nav = (text: string, nx: number, run: () => void, align: CanvasTextAlign = "left") => {
      g.textAlign = align;
      g.fillStyle = "#2c6e4e";
      g.fillText(text, nx, fy + 20);
      const tw = g.measureText(text).width;
      const x0 = align === "right" ? nx - tw : nx;
      addHit({ x0: x0 - 10, y0: fy - 16, x1: x0 + tw + 10, y1: fy + 36, run });
      g.textAlign = "left";
    };
    nav("☰ index", x, () => openProject(null));
    const next = projects[(i + 1) % projects.length];
    nav(`next: ${next.index} →`, w - x, () => openProject(next.id), "right");
  };
  const tex = useCanvasTexture(PAGE_PX.w, PAGE_PX.h, draw);
  useEffect(() => {
    texRef.current = tex;
  }, [tex]);
  return (
    <group position={[0, 0.007, 0]}>
      <mesh position={[0, -0.002, 0]}>
        <boxGeometry args={[FW - 0.02, 0.004, FD - 0.016]} />
        <meshStandardMaterial color="#e9ece6" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.0015, 0]} rotation={[-Math.PI / 2, 0, 0]} {...handlers}>
        <planeGeometry args={[FW - 0.02, FD - 0.016]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
}
