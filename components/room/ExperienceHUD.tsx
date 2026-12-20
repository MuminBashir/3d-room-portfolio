"use client";
import { motion } from "framer-motion";
import { LogOut } from "lucide-react";
import { experience } from "@/lib/content";
import { useStore } from "@/lib/store";
import { openPanel } from "@/lib/actions";

/** While at the career board: one button per note (pick up / put back) and the picked note as HTML for screen readers. */
export default function ExperienceHUD() {
  const picked = useStore((s) => s.station);
  const set = useStore((s) => s.set);
  const e = experience.find((x) => x.id === picked);
  const chrono = [...experience].reverse();

  return (
    <>
      <motion.nav
        aria-label="Career notes"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0, transition: { delay: 0.4 } }}
        exit={{ opacity: 0, y: 16 }}
        className="glass fixed inset-x-0 bottom-4 z-30 mx-auto flex w-fit max-w-[calc(100%-24px)] flex-wrap items-center justify-center gap-1 rounded-full p-1.5 text-sm"
      >
        {chrono.map((x) => (
          <button
            key={x.id}
            onClick={() => set({ station: picked === x.id ? null : x.id })}
            aria-pressed={picked === x.id}
            className={`rounded-full px-3 py-1.5 transition ${picked === x.id ? "bg-signal text-void" : "text-soft/80 hover:bg-soft/5 hover:text-soft"}`}
          >
            {x.company}
          </button>
        ))}
        <button onClick={() => openPanel(null)} className="flex items-center gap-1 rounded-full border border-soft/15 px-3 py-1.5 text-soft/75 hover:border-signal/50 hover:text-soft">
          <LogOut size={13} /> Leave board
        </button>
      </motion.nav>

      <section className="sr-only" aria-live="polite">
        {e && (
          <>
            <h2>
              {e.role}, {e.company}
            </h2>
            <p>
              {e.dates}, {e.location}
            </p>
            <ul>
              {e.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <p>Technologies: {e.tech.join(", ")}.</p>
          </>
        )}
      </section>
    </>
  );
}
