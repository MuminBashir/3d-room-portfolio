"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CornerDownLeft, Hash, Search, Sparkles, Terminal as TermIcon } from "lucide-react";
import { useStore } from "@/lib/store";
import { copyEmail, openPanel, openResume } from "@/lib/actions";
import { runTerminalCommand } from "@/lib/terminalStore";
import { projects, roomObjects } from "@/lib/content";
import { useRouter } from "next/navigation";

type Item = { id: string; group: "Navigate" | "Terminal" | "Actions" | "Projects"; label: string; hint?: string; run: () => void };

export default function CommandPalette() {
  const open = useStore((s) => s.paletteOpen);
  const set = useStore((s) => s.set);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-start justify-center bg-void/60 px-4 pt-[14vh] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && set({ paletteOpen: false })}
        >
          <PaletteBody />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Mounted fresh on every open, so query/selection start empty. */
function PaletteBody() {
  const set = useStore((s) => s.set);
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const restore = useRef<HTMLElement | null>(null);

  const items = useMemo<Item[]>(() => {
    const s = useStore.getState;
    return [
      ...roomObjects.map((o, i) => ({
        id: `obj-${o.id}`,
        group: "Navigate" as const,
        label: `Open ${o.label} — ${o.object}`,
        hint: String(i + 1),
        run: () => openPanel(o.id),
      })),
      { id: "nav-contact-page", group: "Navigate" as const, label: "Go to contact page", run: () => router.push("/contact") },
      ...projects.map((p) => ({
        id: `proj-${p.id}`,
        group: "Projects" as const,
        label: p.title,
        run: () => {
          openPanel("projects");
          set({ project: p.id });
        },
      })),
      ...["help", "about", "experience", "projects --all", "skills", "stack", "education", "philosophy", "contact", "whoami"].map((c) => ({
        id: `term-${c}`,
        group: "Terminal" as const,
        label: `Run: ${c}`,
        run: () => runTerminalCommand(c),
      })),
      { id: "a-copy", group: "Actions" as const, label: "Copy email address", run: copyEmail },
      { id: "a-resume", group: "Actions" as const, label: "Open resume", run: openResume },
      { id: "a-music", group: "Actions" as const, label: "Mute / play music", run: () => set({ musicMuted: !s().musicMuted }) },
      { id: "a-sound", group: "Actions" as const, label: "Toggle sound effects", run: () => set({ sound: !s().sound }) },
      { id: "a-motion", group: "Actions" as const, label: "Toggle low-motion mode", run: () => set({ reducedMotion: !s().reducedMotion }) },
      { id: "a-q-high", group: "Actions" as const, label: "Quality: High", run: () => set({ quality: "high" }) },
      { id: "a-q-low", group: "Actions" as const, label: "Quality: Low", run: () => set({ quality: "low" }) },
      { id: "a-q-auto", group: "Actions" as const, label: "Quality: Auto", run: () => set({ quality: "auto" }) },
      { id: "a-keys", group: "Actions" as const, label: "Show keyboard shortcuts", hint: "?", run: () => set({ shortcutsOpen: true }) },
    ];
  }, [set, router]);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return items;
    return items.filter((i) => {
      const hay = `${i.group} ${i.label}`.toLowerCase();
      let k = 0;
      for (const ch of t) {
        k = hay.indexOf(ch, k);
        if (k < 0) return false;
        k++;
      }
      return true;
    });
  }, [q, items]);

  useEffect(() => {
    restore.current = document.activeElement as HTMLElement;
    const t = setTimeout(() => input.current?.focus(), 20);
    return () => {
      clearTimeout(t);
      restore.current?.focus?.({ preventScroll: true });
    };
  }, []);

  const choose = (it?: Item) => {
    if (!it) return;
    set({ paletteOpen: false });
    setTimeout(it.run, 60);
  };

  return (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={{ y: -12, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: -12, scale: 0.98 }}
            className="glass-strong edge-glow w-full max-w-xl overflow-hidden rounded-2xl"
          >
            <div className="flex items-center gap-3 border-b border-soft/10 px-4">
              <Search size={16} className="text-slate" aria-hidden />
              <input
                ref={input}
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setSel(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSel((s) => Math.min(filtered.length - 1, s + 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSel((s) => Math.max(0, s - 1));
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    choose(filtered[sel]);
                  }
                }}
                placeholder="Open an object, run a command…"
                className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-slate"
                role="combobox"
                aria-expanded="true"
                aria-controls="palette-list"
                aria-activedescendant={filtered[sel] ? `pal-${filtered[sel].id}` : undefined}
              />
              <kbd className="rounded border border-soft/15 px-1.5 font-mono text-[11px] text-slate">esc</kbd>
            </div>
            <ul id="palette-list" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
              {filtered.length === 0 && <li className="px-3 py-6 text-center text-sm text-slate">No matches</li>}
              {filtered.map((it, i) => {
                const prev = filtered[i - 1];
                return (
                  <li key={it.id} role="presentation">
                    {(!prev || prev.group !== it.group) && (
                      <p className="px-3 pb-1 pt-3 font-mono text-[10px] uppercase tracking-widest text-slate">{it.group}</p>
                    )}
                    <button
                      id={`pal-${it.id}`}
                      role="option"
                      aria-selected={i === sel}
                      onMouseMove={() => setSel(i)}
                      onClick={() => choose(it)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${i === sel ? "bg-signal/10 text-soft" : "text-soft/75"}`}
                    >
                      <span className={i === sel ? "text-signal" : "text-slate"}>
                        {it.group === "Terminal" ? <TermIcon size={14} /> : it.group === "Navigate" ? <Hash size={14} /> : <Sparkles size={14} />}
                      </span>
                      <span className="flex-1 truncate">{it.label}</span>
                      {it.hint && <kbd className="rounded border border-soft/15 px-1.5 font-mono text-[10px] text-slate">{it.hint}</kbd>}
                      {i === sel && <CornerDownLeft size={13} className="text-slate" aria-hidden />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
  );
}
