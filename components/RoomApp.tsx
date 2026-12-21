"use client";
import dynamic from "next/dynamic";
import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Briefcase, FolderOpen, GraduationCap, Mail, Mouse, Server, Sparkles, Swords, Terminal as TermIcon, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { profile, roomObjects, type PanelId } from "@/lib/content";
import { openPanel } from "@/lib/actions";
import { useEnvironment } from "@/lib/useEnvironment";
import TopBar from "./navigation/TopBar";
import CommandPalette from "./navigation/CommandPalette";
import ShortcutsDialog from "./navigation/ShortcutsDialog";
import TerminalInput from "./room/TerminalInput";
import FiguresHUD from "./room/FiguresHUD";
import RoomLabels from "./room/RoomLabels";
import ProjectsHUD from "./room/ProjectsHUD";
import SkillsHUD from "./room/SkillsHUD";
import ExperienceHUD from "./room/ExperienceHUD";
import AboutHUD from "./room/AboutHUD";
import ContactHUD from "./room/ContactHUD";
import EducationHUD from "./room/EducationHUD";
import { useRoomSounds } from "@/lib/useRoomSounds";
import { useAutoLamps } from "@/lib/useAutoLamps";
import { useTimeTheme } from "@/lib/time";
import Toast from "./ui/Toast";

const RoomCanvas = dynamic(() => import("./room/RoomCanvas"), { ssr: false });

const ICONS: Record<PanelId, typeof TermIcon> = {
  terminal: TermIcon,
  projects: FolderOpen,
  experience: Briefcase,
  skills: Server,
  education: GraduationCap,
  about: Sparkles,
  contact: Mail,
  figures: Swords,
};

export default function RoomApp() {
  useEnvironment();
  useRoomSounds();
  useAutoLamps();
  useTimeTheme();
  const webgl = useStore((s) => s.webgl);
  const panel = useStore((s) => s.panel);
  const intro = useStore((s) => s.intro);
  const hovered = useStore((s) => s.hovered);
  const clockFocus = useStore((s) => s.clockFocus);

  // keyboard: Esc, / or ⌘K palette, ? shortcuts, 1–7 open objects
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useStore.getState();
      const t = e.target as HTMLElement;
      const typing = t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        s.set({ paletteOpen: !s.paletteOpen });
        return;
      }
      if (e.key === "Escape") {
        if (s.closeTop()) e.preventDefault();
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey || s.paletteOpen) return;
      if (e.key === "/") {
        e.preventDefault();
        s.set({ paletteOpen: true });
      } else if (e.key === "?") {
        e.preventDefault();
        s.set({ shortcutsOpen: !s.shortcutsOpen });
      } else if (/^[1-7]$/.test(e.key)) {
        openPanel(roomObjects[Number(e.key) - 1].id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden bg-void">
      {webgl ? <RoomCanvas /> : <NoWebGL />}

      {webgl && <RoomLabels />}
      <TopBar page="room" />

      <h1 className="sr-only">
        {profile.name} — {profile.role}. An interactive 3D room portfolio.
      </h1>

      {/* welcome card */}
      <AnimatePresence>
        {intro && !panel && !clockFocus && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 0.8, duration: 0.6 } }}
            exit={{ opacity: 0, y: 20 }}
            className="glass-strong fixed bottom-28 left-4 z-30 max-w-sm rounded-3xl p-6 max-md:inset-x-3 max-md:bottom-24 max-md:max-w-none max-md:p-5 md:left-6"
            aria-labelledby="intro-title"
          >
            <button onClick={() => useStore.getState().set({ intro: false })} className="absolute right-4 top-4 rounded-full p-1 text-slate hover:text-soft" aria-label="Dismiss welcome">
              <X size={15} />
            </button>
            <p className="eyebrow">{profile.eyebrow}</p>
            <h2 id="intro-title" className="h-display mt-3 text-3xl font-semibold leading-tight max-md:text-2xl">
              {profile.headline}
            </h2>
            <p className="mt-3 text-[15px] text-soft/70 max-md:hidden">{profile.body}</p>
            <p className="mt-4 flex items-center gap-2 font-mono text-[11px] text-slate">
              <Mouse size={13} /> Click any object in the room · drag to look around
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button className="btn btn-primary btn-sm" onClick={() => openPanel("terminal")}>
                <TermIcon size={14} /> Open Terminal
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => useStore.getState().set({ intro: false })}>
                Explore the room
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* object dock — every object, reachable by keyboard and screen readers */}
      <nav
        aria-label="Room objects"
        className={`fixed inset-x-0 bottom-4 z-30 flex justify-center px-3 transition-all duration-300 ${panel || clockFocus ? "pointer-events-none translate-y-24 opacity-0" : ""}`}
      >
        <ul className="glass flex max-w-full gap-1 overflow-x-auto rounded-full p-1.5">
          {roomObjects.map((o, i) => {
            const Icon = ICONS[o.id];
            const on = hovered === o.id;
            return (
              <li key={o.id}>
                <button
                  onClick={() => openPanel(o.id)}
                  onMouseEnter={() => useStore.getState().set({ hovered: o.id })}
                  onMouseLeave={() => useStore.getState().set({ hovered: null })}
                  onFocus={() => useStore.getState().set({ hovered: o.id })}
                  onBlur={() => useStore.getState().set({ hovered: null })}
                  className={`flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-sm transition ${on ? "bg-signal text-void" : "text-soft/80 hover:text-soft"}`}
                  title={`${o.object} — ${o.hint} (${i + 1})`}
                  aria-label={`${o.label}: ${o.object}. ${o.hint}`}
                >
                  <Icon size={15} />
                  <span className="max-lg:hidden">{o.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <AnimatePresence>{panel === "terminal" && <TerminalInput key="term" />}</AnimatePresence>
      <AnimatePresence>{panel === "projects" && <ProjectsHUD key="projects" />}</AnimatePresence>
      <AnimatePresence>{panel === "skills" && <SkillsHUD key="skills" />}</AnimatePresence>
      <AnimatePresence>{panel === "experience" && <ExperienceHUD key="experience" />}</AnimatePresence>
      <AnimatePresence>{panel === "about" && <AboutHUD key="about" />}</AnimatePresence>
      <AnimatePresence>{panel === "contact" && <ContactHUD key="contact" />}</AnimatePresence>
      <AnimatePresence>{panel === "education" && <EducationHUD key="education" />}</AnimatePresence>
      <AnimatePresence>{panel === "figures" && <FiguresHUD key="figures" />}</AnimatePresence>
      <CommandPalette />
      <ShortcutsDialog />
      <Toast />
    </div>
  );
}

function NoWebGL() {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="scene-fallback absolute inset-0" />
      <p className="relative max-w-sm px-6 text-center font-mono text-xs text-slate">
        3D isn&apos;t available in this browser, so the room is hidden — every object is still reachable from the list below.
      </p>
    </div>
  );
}
