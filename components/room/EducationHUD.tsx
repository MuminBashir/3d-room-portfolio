"use client";
import { motion } from "framer-motion";
import { LogOut } from "lucide-react";
import { education } from "@/lib/content";
import { useStore } from "@/lib/store";
import { openPanel } from "@/lib/actions";

/** While at the shelves: pick up any certificate, or leave. Details mirrored as HTML for screen readers. */
export default function EducationHUD() {
  const cert = useStore((s) => s.cert);
  const set = useStore((s) => s.set);
  const short = ["DSA", "OOP", "Networking", "Architecture", "Embedded"];
  const items = [{ id: "degree", label: "B.Tech", title: education.degree }, ...education.coursework.map((c, i) => ({ id: `course-${i}`, label: short[i] ?? c, title: c }))];
  const pick = (id: string) => set({ cert: cert === id ? null : id });
  return (
    <>
      <motion.nav
        aria-label="Certificates"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0, transition: { delay: 0.4 } }}
        exit={{ opacity: 0, y: 16 }}
        className="glass fixed inset-x-0 bottom-4 z-30 mx-auto flex w-fit max-w-[calc(100%-24px)] flex-wrap items-center justify-center gap-1 rounded-3xl p-1.5 text-xs sm:rounded-full"
      >
        {items.map((x) => (
          <button
            key={x.id}
            onClick={() => pick(x.id)}
            aria-pressed={cert === x.id}
            title={x.title}
            className={`rounded-full px-3 py-1.5 transition ${cert === x.id ? "bg-signal text-void" : "text-soft/80 hover:bg-soft/5 hover:text-soft"}`}
          >
            {x.label}
          </button>
        ))}
        <button onClick={() => openPanel(null)} className="flex items-center gap-1 rounded-full border border-soft/15 px-3 py-1.5 text-soft/75 hover:border-signal/50 hover:text-soft">
          <LogOut size={13} /> Leave
        </button>
      </motion.nav>
      <section className="sr-only" aria-live="polite">
        {cert === "degree" && (
          <p>
            {education.degree}, {education.school}, {education.dates}.
          </p>
        )}
        {cert?.startsWith("course-") && <p>Coursework: {education.coursework[Number(cert.split("-")[1])]}.</p>}
      </section>
    </>
  );
}
