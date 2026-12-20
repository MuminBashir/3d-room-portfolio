"use client";
import { motion } from "framer-motion";
import { FolderOpen, LogOut, X } from "lucide-react";
import { projects } from "@/lib/content";
import { useStore } from "@/lib/store";
import { blip, openPanel } from "@/lib/actions";

/** While at the coffee table: an index to jump between folders, plus the open folder as plain HTML for screen readers. */
export default function ProjectsHUD() {
  const sel = useStore((s) => s.project);
  const set = useStore((s) => s.set);
  const p = projects.find((x) => x.id === sel);
  const open = (id: string | null) => {
    blip(id ? "open" : "click");
    set({ project: id });
  };

  return (
    <>
      <motion.nav
        aria-label="Project index"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0, transition: { delay: 0.4 } }}
        exit={{ opacity: 0, y: 16 }}
        className="glass fixed inset-x-0 bottom-4 z-30 mx-auto flex w-fit max-w-[calc(100%-24px)] flex-wrap items-center justify-center gap-1 rounded-full p-1.5 text-sm"
      >
        <span className="flex items-center gap-1.5 px-3 font-mono text-[11px] uppercase tracking-widest text-slate">
          <FolderOpen size={14} className="text-amber" /> Index
        </span>
        {projects.map((x) => (
          <button
            key={x.id}
            onClick={() => open(x.id)}
            aria-pressed={sel === x.id}
            title={x.title}
            className={`rounded-full px-3 py-1.5 transition ${sel === x.id ? "bg-signal text-void" : "text-soft/80 hover:bg-soft/5 hover:text-soft"}`}
          >
            <span className="font-mono text-xs">{x.index}</span>
            <span className="ml-1.5 hidden lg:inline">{x.title.split(" — ")[0].split(" and ")[0]}</span>
          </button>
        ))}
        {sel && (
          <button onClick={() => open(null)} className="flex items-center gap-1 rounded-full px-3 py-1.5 text-soft/75 hover:text-soft">
            <X size={13} /> Close folder
          </button>
        )}
        <button onClick={() => openPanel(null)} className="flex items-center gap-1 rounded-full border border-soft/15 px-3 py-1.5 text-soft/75 hover:border-signal/50 hover:text-soft">
          <LogOut size={13} /> Leave table
        </button>
      </motion.nav>

      {!sel && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { delay: 0.8 } }}
          exit={{ opacity: 0 }}
          className="pointer-events-none fixed inset-x-0 top-24 z-20 mx-auto w-fit rounded-full bg-void/70 px-4 py-2 font-mono text-xs text-soft/80 backdrop-blur"
        >
          Click a folder — or a line on the index card — to open it
        </motion.p>
      )}

      {/* the open folder's content as HTML, for screen readers */}
      <section className="sr-only" aria-live="polite">
        {p && (
          <>
            <h2>
              Project {p.index}: {p.title}
            </h2>
            <p>{p.context}</p>
            <p>{p.contribution}</p>
            <p>Architecture: {p.architecture.join(", then ")}.</p>
            <p>Skills used: {p.tech.join(", ")}.</p>
            <ul>
              {p.links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} target="_blank" rel="noreferrer">
                    {l.label} (placeholder link)
                  </a>
                </li>
              ))}
            </ul>
            <p>
              {p.evidence} {p.disclosure}
            </p>
          </>
        )}
      </section>
    </>
  );
}
