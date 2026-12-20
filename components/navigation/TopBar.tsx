"use client";
import Link from "next/link";
import { Box, Command, Mail, Moon, Music2, Sun, VolumeX } from "lucide-react";
import { toggleTheme, useTime } from "@/lib/time";
import { useStore } from "@/lib/store";
import { openPanel } from "@/lib/actions";
import { profile } from "@/lib/content";

export default function TopBar({ page }: { page: "room" | "contact" }) {
  const set = useStore((s) => s.set);
  const muted = useStore((s) => s.musicMuted);
  const theme = useTime((s) => s.theme);
  const link = "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition";

  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-3 sm:top-4">
      <nav
        aria-label="Primary"
        className="pointer-events-auto flex w-full max-w-6xl items-center gap-1 rounded-full border border-soft/10 bg-panel/80 px-2 py-1.5 shadow-[0_10px_40px_-14px_rgba(0,0,0,0.45)] backdrop-blur-xl"
      >
        <Link
          href="/"
          onClick={() => page === "room" && openPanel(null)}
          className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 transition hover:bg-soft/5"
          aria-label={`${profile.name} — the room`}
        >
          <span className="grid h-8 w-8 place-items-center rounded-full bg-signal font-display text-sm font-bold text-void">{profile.initials}</span>
          <span className="hidden leading-tight sm:block">
            <span className="block font-display text-sm font-semibold">{profile.name}</span>
            <span className="block font-mono text-[10px] text-slate">{profile.role}</span>
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-1">
          <Link href="/" aria-current={page === "room" ? "page" : undefined} className={`${link} ${page === "room" ? "bg-signal text-void" : "text-soft/75 hover:text-soft"}`}>
            <Box size={14} /> <span className="hidden sm:inline">Room</span>
          </Link>
          <Link href="/contact" aria-current={page === "contact" ? "page" : undefined} className={`${link} ${page === "contact" ? "bg-signal text-void" : "text-soft/75 hover:text-soft"}`}>
            <Mail size={14} /> <span className="hidden sm:inline">Contact</span>
          </Link>
          <button
            onClick={toggleTheme}
            className="rounded-full p-2 text-soft/75 transition hover:bg-soft/5 hover:text-soft"
            aria-label={theme === "dark" ? "Switch to light (daytime)" : "Switch to dark (night)"}
            title={theme === "dark" ? "Light" : "Dark"}
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          {page === "room" && (
            <>
              <button
                onClick={() => set({ musicMuted: !muted })}
                className={`rounded-full p-2 transition hover:bg-soft/5 ${muted ? "text-slate" : "text-signal"}`}
                aria-label={muted ? "Play music" : "Mute music"}
                aria-pressed={!muted}
                title={muted ? "Play music" : "Mute music"}
              >
                {muted ? <VolumeX size={16} /> : <Music2 size={16} />}
              </button>
              <button
                onClick={() => set({ paletteOpen: true })}
                className="flex items-center gap-1.5 rounded-full border border-soft/10 px-2.5 py-1.5 font-mono text-[11px] text-slate transition hover:border-signal/40 hover:text-soft"
                aria-label="Open command palette"
              >
                <Command size={12} /> K
              </button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
