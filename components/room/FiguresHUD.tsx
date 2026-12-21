"use client";
import { motion } from "framer-motion";
import { LogOut } from "lucide-react";
import { useStore } from "@/lib/store";
import { openPanel } from "@/lib/actions";
import { FIGURES } from "./AnimeShelf";

/** At the anime shelf: one button per figure (look closer), or leave. */
export default function FiguresHUD() {
  const picked = useStore((s) => s.figure);
  const set = useStore((s) => s.set);
  return (
    <motion.nav
      aria-label="Figures"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0, transition: { delay: 0.4 } }}
      exit={{ opacity: 0, y: 16 }}
      className="glass fixed inset-x-0 bottom-4 z-30 mx-auto flex w-fit max-w-[calc(100%-24px)] flex-wrap items-center justify-center gap-1 rounded-full p-1.5 text-sm"
    >
      {FIGURES.map((f) => (
        <button
          key={f.id}
          onClick={() => set({ figure: picked === f.id ? null : f.id })}
          aria-pressed={picked === f.id}
          className={`rounded-full px-3 py-1.5 transition ${picked === f.id ? "bg-signal text-void" : "text-soft/80 hover:bg-soft/5 hover:text-soft"}`}
        >
          {f.name}
        </button>
      ))}
      <button onClick={() => openPanel(null)} className="flex items-center gap-1 rounded-full border border-soft/15 px-3 py-1.5 text-soft/75 hover:border-signal/50 hover:text-soft">
        <LogOut size={13} /> Leave
      </button>
    </motion.nav>
  );
}
