"use client";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useStore } from "@/lib/store";
import { roomObjects } from "@/lib/content";

const ROWS: [string[], string][] = [
  [["/"], "Open command palette"],
  [["⌘", "K"], "Open command palette (Ctrl+K on Windows / Linux)"],
  [["Esc"], "Close a panel · back to the room"],
  [["?"], "Show this list"],
  [["1", "–", "7"], `Open an object (${roomObjects.map((o) => o.label).join(", ")})`],
  [["drag"], "Look around the room · scroll / pinch to zoom"],
  [["↑", "↓"], "Terminal: cycle command history"],
  [["Tab"], "Terminal: complete a command"],
];

export default function ShortcutsDialog() {
  const open = useStore((s) => s.shortcutsOpen);
  const set = useStore((s) => s.set);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] grid place-items-center bg-void/60 px-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && set({ shortcutsOpen: false })}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="kbd-title"
            initial={{ scale: 0.97, y: 8 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.97, y: 8 }}
            className="glass-strong w-full max-w-md rounded-2xl p-6"
          >
            <div className="flex items-center justify-between">
              <h2 id="kbd-title" className="h-display text-xl font-semibold">
                Keyboard shortcuts
              </h2>
              <button autoFocus className="rounded-full p-2 text-slate hover:text-soft" onClick={() => set({ shortcutsOpen: false })} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <dl className="mt-4 space-y-2.5">
              {ROWS.map(([keys, d]) => (
                <div key={d} className="flex items-start justify-between gap-4 text-sm">
                  <dt className="flex shrink-0 gap-1">
                    {keys.map((k) => (
                      <kbd key={k} className="min-w-6 rounded border border-soft/15 bg-void/60 px-1.5 py-0.5 text-center font-mono text-[11px]">
                        {k}
                      </kbd>
                    ))}
                  </dt>
                  <dd className="text-right text-soft/70">{d}</dd>
                </div>
              ))}
            </dl>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
