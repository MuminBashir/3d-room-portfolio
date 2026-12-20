"use client";
import { motion } from "framer-motion";
import { LogOut, Server, X } from "lucide-react";
import { skillGroups, techInfo, techUsage } from "@/lib/content";
import { useStore } from "@/lib/store";
import { blip, openPanel } from "@/lib/actions";
import { GROUP_COLORS, RACK_NAMES } from "./SkillsRack";

/** While at the server rack: jump to any drawer, plus the selection as plain HTML for screen readers. */
export default function SkillsHUD() {
  const unit = useStore((s) => s.rackUnit);
  const skill = useStore((s) => s.skill);
  const set = useStore((s) => s.set);
  const grp = skillGroups.find((g) => g.id === unit);
  const usage = skill ? techUsage(skill) : null;

  return (
    <>
      <motion.nav
        aria-label="Rack drawers"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0, transition: { delay: 0.4 } }}
        exit={{ opacity: 0, y: 16 }}
        className="glass fixed inset-x-0 bottom-4 z-30 mx-auto flex w-fit max-w-[calc(100%-24px)] flex-wrap items-center justify-center gap-1 rounded-3xl p-1.5 text-xs sm:rounded-full"
      >
        <span className="flex items-center gap-1.5 px-2.5 font-mono text-[11px] uppercase tracking-widest text-slate">
          <Server size={14} className="text-mint" /> Drawers
        </span>
        {skillGroups.map((g, i) => (
          <button
            key={g.id}
            onClick={() => {
              blip("open");
              set({ rackUnit: unit === g.id ? null : g.id, skill: null });
            }}
            aria-pressed={unit === g.id}
            title={g.label}
            className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 font-mono transition ${unit === g.id ? "bg-soft/10 text-soft" : "text-soft/70 hover:bg-soft/5 hover:text-soft"}`}
          >
            <span className="h-2 w-2 rounded-full" style={{ background: GROUP_COLORS[i] }} />
            <span className="hidden xl:inline">{RACK_NAMES[g.id].split(" / ")[0]}</span>
            <span className="xl:hidden">{i + 1}</span>
          </button>
        ))}
        {unit && (
          <button onClick={() => set({ rackUnit: null, skill: null })} className="flex items-center gap-1 rounded-full px-2.5 py-1.5 text-soft/75 hover:text-soft">
            <X size={13} /> Close drawer
          </button>
        )}
        <button onClick={() => openPanel(null)} className="flex items-center gap-1 rounded-full border border-soft/15 px-2.5 py-1.5 text-soft/75 hover:border-signal/50 hover:text-soft">
          <LogOut size={13} /> Leave rack
        </button>
      </motion.nav>

      {!unit && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { delay: 0.9 } }}
          exit={{ opacity: 0 }}
          className="pointer-events-none fixed inset-x-0 top-24 z-20 mx-auto w-fit rounded-full bg-void/70 px-4 py-2 font-mono text-xs text-soft/80 backdrop-blur"
        >
          Click a drawer
        </motion.p>
      )}

      {/* selection as HTML, for screen readers (and keyboard users) */}
      <section className="sr-only" aria-live="polite">
        {grp && (
          <>
            <h2>{grp.label} drawer</h2>
            <ul>
              {grp.items.map((t) => (
                <li key={t}>
                  <button onClick={() => set({ skill: t })}>{t}</button>
                </li>
              ))}
            </ul>
          </>
        )}
        {skill && usage && (
          <div>
            <h3>{skill}</h3>
            <p>{techInfo[skill]}</p>
            <p>
              Appears in: {[...usage.roles.map((r) => `${r.role} at ${r.company}`), ...usage.projs.map((p) => `project ${p.title}`)].join("; ") || "the resume's technical skills list"}.
            </p>
          </div>
        )}
      </section>
    </>
  );
}
