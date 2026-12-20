"use client";
import { FileText, Mail } from "lucide-react";
import { GithubIcon, LinkedinIcon } from "@/components/ui/BrandIcons";
import { profile } from "@/lib/content";
import { openResume } from "@/lib/actions";

const COPYRIGHT_YEAR = 2026;

export default function Footer() {
  const link = "inline-flex items-center gap-1.5 text-soft/70 transition hover:text-signal";
  return (
    <footer className="relative z-10 border-t border-soft/8 px-5 py-10 sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-display font-semibold">
            {profile.name} <span className="font-normal text-slate">— {profile.role}</span>
          </p>
          <p className="mt-1 text-sm text-slate">Built with curiosity, automation and a little bit of Three.js.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <a href={`mailto:${profile.email}`} className={link}>
            <Mail size={14} /> {profile.email}
          </a>
          {profile.linkedin ? (
            <a href={profile.linkedin} target="_blank" rel="noreferrer" className={link}>
              <LinkedinIcon size={13} /> LinkedIn
            </a>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-slate/60" title="URL to be added">
              <LinkedinIcon size={13} /> LinkedIn
            </span>
          )}
          {profile.github ? (
            <a href={profile.github} target="_blank" rel="noreferrer" className={link}>
              <GithubIcon size={13} /> GitHub
            </a>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-slate/60" title="URL to be added">
              <GithubIcon size={13} /> GitHub
            </span>
          )}
          <button onClick={openResume} className={link}>
            <FileText size={14} /> Resume
          </button>
        </nav>
      </div>
      <p className="mx-auto mt-6 max-w-7xl font-mono text-[11px] text-slate">© {COPYRIGHT_YEAR} {profile.name}. All rights reserved.</p>
    </footer>
  );
}
