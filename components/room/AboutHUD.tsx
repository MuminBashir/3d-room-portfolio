"use client";
import { motion } from "framer-motion";
import { LogOut, RefreshCw } from "lucide-react";
import { about, profile } from "@/lib/content";
import { useStore } from "@/lib/store";
import { openPanel } from "@/lib/actions";

/** While holding the portrait: flip it, or put it back. Details mirrored as HTML for screen readers. */
export default function AboutHUD() {
  const flipped = useStore((s) => s.aboutFlipped);
  const set = useStore((s) => s.set);
  return (
    <>
      <motion.nav
        aria-label="Portrait"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0, transition: { delay: 0.4 } }}
        exit={{ opacity: 0, y: 16 }}
        className="glass fixed inset-x-0 bottom-4 z-30 mx-auto flex w-fit items-center gap-1 rounded-full p-1.5 text-sm"
      >
        <button onClick={() => set({ aboutFlipped: !flipped })} aria-pressed={flipped} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-soft/80 hover:bg-soft/5 hover:text-soft">
          <RefreshCw size={13} /> Flip
        </button>
        <button onClick={() => openPanel(null)} className="flex items-center gap-1 rounded-full border border-soft/15 px-3 py-1.5 text-soft/75 hover:border-signal/50 hover:text-soft">
          <LogOut size={13} /> Put back
        </button>
      </motion.nav>
      <section className="sr-only" aria-live="polite">
        {flipped && (
          <>
            <h2>{profile.name}</h2>
            <p>
              {profile.role}, {profile.location} ({profile.workMode})
            </p>
            <p>{about.copy}</p>
            <p>{profile.email}</p>
          </>
        )}
      </section>
    </>
  );
}
