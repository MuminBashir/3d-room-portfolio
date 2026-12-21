"use client";
import { motion } from "framer-motion";
import { LogOut } from "lucide-react";
import { profile } from "@/lib/content";
import { openPanel } from "@/lib/actions";

/** At the phone: leave. Links mirrored as HTML for keyboard and screen readers. */
export default function ContactHUD() {
  return (
    <>
      <motion.nav
        aria-label="Phone"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0, transition: { delay: 0.4 } }}
        exit={{ opacity: 0, y: 16 }}
        className="glass fixed inset-x-0 bottom-4 z-30 mx-auto flex w-fit items-center gap-1 rounded-full p-1.5 text-sm"
      >
        <button onClick={() => openPanel(null)} className="flex items-center gap-1 rounded-full border border-soft/15 px-3 py-1.5 text-soft/75 hover:border-signal/50 hover:text-soft">
          <LogOut size={13} /> Leave
        </button>
      </motion.nav>
      <ul className="sr-only">
        <li>
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
        </li>
        {profile.showPhone && (
          <li>
            <a href={`tel:${profile.phone.replace(/\s/g, "")}`}>{profile.phone}</a>
          </li>
        )}
        <li>
          <a href={profile.linkedin} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
        </li>
        <li>
          <a href={profile.github} target="_blank" rel="noreferrer">
            GitHub
          </a>
        </li>
      </ul>
    </>
  );
}
