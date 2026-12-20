"use client";
import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Keyboard, LogOut } from "lucide-react";
import { useTerminal, pressKey } from "@/lib/terminalStore";
import { openPanel } from "@/lib/actions";

/**
 * While you're at the PC: a visually hidden input receives your real keyboard
 * (and opens the on-screen keyboard on phones); the 3D monitor draws what you type.
 */
export default function TerminalInput() {
  const value = useTerminal((s) => s.value);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => input.current?.focus({ preventScroll: true }), 500);
    return () => clearTimeout(t);
  }, []);

  // keep the real caret in sync with the one drawn on the monitor
  useEffect(
    () =>
      useTerminal.subscribe((s) => {
        const el = input.current;
        if (el && document.activeElement === el && el.selectionStart !== s.caret) el.setSelectionRange(s.caret, s.caret);
      }),
    [],
  );

  const sync = () => {
    const el = input.current;
    if (el) useTerminal.setState({ caret: el.selectionStart ?? el.value.length });
  };

  return (
    <>
      <input
        id="terminal-input"
        ref={input}
        value={value}
        onChange={(e) => useTerminal.getState().setInput(e.target.value, e.target.selectionStart ?? e.target.value.length)}
        onKeyDown={(e) => {
          pressKey(e.key);
          const t = useTerminal.getState();
          if (e.key === "Enter") {
            e.preventDefault();
            t.exec();
          } else if (e.key === "Tab") {
            e.preventDefault();
            t.tab();
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            t.historyUp();
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            t.historyDown();
          } else if (e.key === "PageUp") {
            e.preventDefault();
            t.scrollBy(10);
          } else if (e.key === "PageDown") {
            e.preventDefault();
            t.scrollBy(-10);
          } else if (e.key === "l" && e.ctrlKey) {
            e.preventDefault();
            t.exec("clear");
          }
        }}
        onKeyUp={sync}
        onSelect={sync}
        className="fixed bottom-0 left-0 h-px w-px text-base opacity-0"
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="go"
        aria-label="Terminal on Mumin's PC. Type a command such as help, then press Enter. Output is read below."
      />
      <TerminalLog />
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0, transition: { delay: 0.5 } }}
        exit={{ opacity: 0, y: 16 }}
        className="glass fixed inset-x-0 bottom-4 z-30 mx-auto flex w-fit max-w-[calc(100%-24px)] flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-full px-4 py-2 text-xs text-soft/75"
      >
        <span className="flex items-center gap-1.5 font-mono">
          <Keyboard size={14} className="text-signal" /> type on your keyboard or click the desk keys
        </span>
        <span className="hidden font-mono text-slate md:inline">↑↓ history · tab complete · esc to leave</span>
        <button
          className="rounded-full border border-soft/15 px-2.5 py-1 font-mono text-soft md:hidden"
          onClick={() => input.current?.focus()}
        >
          open keyboard
        </button>
        <button className="flex items-center gap-1 rounded-full border border-soft/15 px-2.5 py-1 hover:border-signal/50 hover:text-soft" onClick={() => openPanel(null)}>
          <LogOut size={12} /> Leave PC
        </button>
      </motion.div>
    </>
  );
}

/** Screen-reader mirror of the latest output (the monitor itself is a canvas). */
function TerminalLog() {
  const last = useTerminal((s) => s.entries.at(-1));
  const text = last ? last.lines.map((l) => l.map((s) => (typeof s === "string" ? s : s.t)).join("")).join("\n") : "";
  return (
    <div className="sr-only" role="log" aria-live="polite">
      {text}
    </div>
  );
}
