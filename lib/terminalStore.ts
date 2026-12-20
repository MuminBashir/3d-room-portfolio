"use client";
import { create } from "zustand";
import { CommandHistory } from "@/components/terminal/commandHistory";
import { complete, run, type Line } from "@/components/terminal/commandRegistry";
import { openPanel, openResume } from "./actions";
import { sfx } from "./audio";

/**
 * State of the PC terminal, shared by the 3D monitor (which draws it), the 3D
 * keyboard (which types into it) and the hidden input that receives the real
 * keyboard. It only runs the fixed, safe command registry — never a shell.
 */

export type Entry = { id: number; cmd: string | null; lines: Line[] };

type TState = {
  entries: Entry[];
  value: string;
  caret: number;
  hint: string[];
  scroll: number; // rows scrolled up from the bottom
  exec: (raw?: string) => void;
  insert: (text: string) => void;
  backspace: () => void;
  moveCaret: (d: number) => void;
  setInput: (value: string, caret: number) => void;
  historyUp: () => void;
  historyDown: () => void;
  tab: () => void;
  scrollBy: (rows: number) => void;
};

const MAX = 80;
let uid = 0;
const history = new CommandHistory();

/** Physical / virtual key presses, read by the 3D keyboard to animate keys (no re-render needed). */
export const keyPresses = new Map<string, number>();
export function pressKey(key: string) {
  keyPresses.set(key.length === 1 ? key.toLowerCase() : key, performance.now());
  if (key === "Enter") sfx("keyEnter");
  else if (key.length === 1 || ["Backspace", "Tab", "ArrowUp", "ArrowDown", "Escape"].includes(key)) sfx("key");
}

export const useTerminal = create<TState>((set, get) => ({
  entries: [{ id: uid++, cmd: "help", lines: run("help").lines }],
  value: "",
  caret: 0,
  hint: [],
  scroll: 0,

  exec: (raw) => {
    const input = (raw ?? get().value).trim();
    const res = run(input);
    history.push(input);
    if (res.action === "exit") {
      set({ value: "", caret: 0, hint: [] });
      openPanel(null);
      return;
    }
    if (res.clear) set({ entries: [], value: "", caret: 0, hint: [], scroll: 0 });
    else
      set((s) => ({
        entries: [...s.entries, { id: uid++, cmd: input, lines: res.lines }].slice(-60),
        value: "",
        caret: 0,
        hint: [],
        scroll: 0,
      }));
    if (res.action === "resume") openResume();
  },

  insert: (text) => {
    const { value, caret } = get();
    const next = (value.slice(0, caret) + text + value.slice(caret)).slice(0, MAX);
    set({ value: next, caret: Math.min(next.length, caret + text.length), hint: [], scroll: 0 });
  },

  backspace: () => {
    const { value, caret } = get();
    if (caret === 0) return;
    set({ value: value.slice(0, caret - 1) + value.slice(caret), caret: caret - 1, hint: [] });
  },

  moveCaret: (d) => {
    const { value, caret } = get();
    set({ caret: Math.max(0, Math.min(value.length, caret + d)) });
  },

  setInput: (value, caret) => set({ value: value.slice(0, MAX), caret: Math.min(caret, MAX), hint: [], scroll: 0 }),

  historyUp: () => {
    const v = history.up(get().value);
    set({ value: v, caret: v.length });
  },
  historyDown: () => {
    const v = history.down();
    set({ value: v, caret: v.length });
  },

  tab: () => {
    const m = complete(get().value);
    if (m.length === 1) set({ value: m[0], caret: m[0].length, hint: [] });
    else if (m.length > 1) {
      let pre = m[0];
      for (const s of m) while (!s.startsWith(pre)) pre = pre.slice(0, -1);
      set({ value: pre, caret: pre.length, hint: m });
    }
  },

  scrollBy: (rows) => set((s) => ({ scroll: Math.max(0, s.scroll + rows) })),
}));

/** Run a command on the PC (used by the command palette). */
export function runTerminalCommand(cmd: string) {
  openPanel("terminal");
  setTimeout(() => useTerminal.getState().exec(cmd), 150);
}
