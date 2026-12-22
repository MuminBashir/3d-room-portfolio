"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { ArrowLeft, ArrowUpRight, Copy, FileText, Mail, MapPin, Phone, Send } from "lucide-react";
import { GithubIcon, LinkedinIcon } from "@/components/ui/BrandIcons";
import { contact, profile } from "@/lib/content";
import { useStore } from "@/lib/store";
import { blip, copyEmail, openResume } from "@/lib/actions";
import { useEnvironment } from "@/lib/useEnvironment";
import { useTimeTheme } from "@/lib/time";
import TopBar from "./navigation/TopBar";
import Toast from "./ui/Toast";
import Footer from "./sections/Footer";

const ContactBeacon = dynamic(() => import("./scenes/ContactBeacon"), { ssr: false });

export default function ContactPage() {
  useEnvironment();
  useTimeTheme();
  const webgl = useStore((s) => s.webgl);
  const quality = useStore((s) => s.resolvedQuality);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") useStore.getState().closeTop();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="relative min-h-svh">
      {/* transmission beacon backdrop */}
      {webgl && (
        <div className="pointer-events-none fixed right-0 top-0 h-[75svh] w-full opacity-90 lg:w-[58%]" aria-hidden>
          <Canvas dpr={quality === "high" ? [1, 1.75] : [1, 1.25]} gl={{ antialias: quality === "high" }}>
            <ContactBeacon />
          </Canvas>
        </div>
      )}
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-r from-void via-void/60 to-transparent max-lg:bg-void/70" aria-hidden />

      <TopBar page="contact" />

      <main id="main" className="relative z-10 mx-auto max-w-6xl px-5 pb-20 pt-32 sm:px-8">
        <Link href="/" className="inline-flex items-center gap-1.5 font-mono text-xs text-slate transition hover:text-signal">
          <ArrowLeft size={13} /> Back to the room
        </Link>
        <p className="eyebrow mt-8">Contact · Open a connection</p>
        <h1 className="h-display mt-3 max-w-2xl text-5xl font-semibold sm:text-6xl">Let&apos;s talk infrastructure.</h1>
        <p className="mt-5 max-w-xl text-lg text-soft/70">{contact.copy}</p>

        <div className="mt-12 grid gap-6 lg:grid-cols-[1fr_1.15fr]">
          <div className="space-y-3">
            <Card icon={<Mail size={18} />} label="Email">
              <a href={`mailto:${profile.email}`} className="break-all text-soft hover:text-signal">
                {profile.email}
              </a>
              <button className="ml-auto rounded-full p-1.5 text-slate hover:text-signal" onClick={copyEmail} aria-label="Copy email address">
                <Copy size={15} />
              </button>
            </Card>
            {profile.showPhone && (
              <Card icon={<Phone size={18} />} label="Phone">
                <a href={`tel:${profile.phone.replace(/\s/g, "")}`} className="hover:text-signal">
                  {profile.phone}
                </a>
              </Card>
            )}
            <Card icon={<LinkedinIcon size={16} />} label="LinkedIn">
              <a href={profile.linkedin} target="_blank" rel="noreferrer" className="flex flex-1 items-center justify-between hover:text-signal">
                linkedin.com/in/mumin-bashir <ArrowUpRight size={15} className="text-slate" />
              </a>
            </Card>
            <Card icon={<GithubIcon size={16} />} label="GitHub">
              <a href={profile.github} target="_blank" rel="noreferrer" className="flex flex-1 items-center justify-between hover:text-signal">
                github.com/MuminBashir <ArrowUpRight size={15} className="text-slate" />
              </a>
            </Card>
            <Card icon={<MapPin size={18} />} label="Based in">
              <span>
                {profile.location} · {profile.workMode}
              </span>
            </Card>
            <Card icon={<FileText size={18} />} label="Resume">
              <button onClick={openResume} className="flex flex-1 items-center justify-between hover:text-signal">
                Open PDF <ArrowUpRight size={15} className="text-slate" />
              </button>
            </Card>
          </div>
          <ContactForm />
        </div>
      </main>
      <Footer />
      <Toast />
    </div>
  );
}

function Card({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="glass flex items-center gap-4 rounded-2xl px-5 py-4 transition hover:border-signal/30">
      <span className="text-signal">{icon}</span>
      <span className="w-20 shrink-0 font-mono text-[11px] uppercase tracking-widest text-slate">{label}</span>
      <div className="flex min-w-0 flex-1 items-center text-[15px]">{children}</div>
    </div>
  );
}

/**
 * Contact form. There is no backend: after validation it composes an email in
 * the visitor's own mail app (mailto). A honeypot field and a minimum fill time
 * keep simple bots out.
 */
function ContactForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const startedAt = useRef(0);
  const showToast = useStore((s) => s.showToast);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") ?? "").trim();
    const email = String(f.get("email") ?? "").trim();
    const subjectIn = String(f.get("subject") ?? "").trim();
    const message = String(f.get("message") ?? "").trim();
    const trap = String(f.get("company_website") ?? "");
    const errs: Record<string, string> = {};
    if (name.length < 2) errs.name = "Please enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errs.email = "Please enter a valid email address.";
    if (message.length < 10) errs.message = "A little more detail, please (10+ characters).";
    if (message.length > 2000) errs.message = "Please keep it under 2000 characters.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (trap || Date.now() - startedAt.current < 2500) {
      showToast("Something looked automated — please try again.");
      return;
    }
    blip("open");
    const subject = encodeURIComponent(subjectIn || `Portfolio enquiry from ${name}`);
    const body = encodeURIComponent(`${message}\n\n— ${name} (${email})`);
    window.location.href = `mailto:${profile.email}?subject=${subject}&body=${body}`;
    showToast("Opening your email app…");
  };

  const field =
    "mt-1.5 w-full rounded-xl border border-soft/12 bg-void/70 px-3.5 py-2.5 text-[15px] text-soft outline-none transition placeholder:text-slate/60 focus:border-signal/60 focus:shadow-[0_0_0_3px_rgba(183,227,138,0.15)]";

  return (
    <form onSubmit={submit} noValidate className="glass-strong relative rounded-3xl p-6 sm:p-8" aria-labelledby="form-title">
      <h2 id="form-title" className="h-display text-2xl font-semibold">
        Send a message
      </h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm text-soft/80">
          Name
          <input name="name" autoComplete="name" className={field} aria-invalid={!!errors.name} aria-describedby={errors.name ? "err-name" : undefined} />
          {errors.name && <span id="err-name" className="mt-1 block text-xs text-amber">{errors.name}</span>}
        </label>
        <label className="text-sm text-soft/80">
          Email
          <input name="email" type="email" autoComplete="email" className={field} aria-invalid={!!errors.email} aria-describedby={errors.email ? "err-email" : undefined} />
          {errors.email && <span id="err-email" className="mt-1 block text-xs text-amber">{errors.email}</span>}
        </label>
      </div>
      <label className="mt-4 block text-sm text-soft/80">
        Subject <span className="text-slate">(optional)</span>
        <input name="subject" className={field} placeholder="Platform engineering role, project, question…" />
      </label>
      <label className="mt-4 block text-sm text-soft/80">
        Message
        <textarea name="message" rows={6} className={`${field} resize-y`} aria-invalid={!!errors.message} aria-describedby={errors.message ? "err-msg" : undefined} />
        {errors.message && <span id="err-msg" className="mt-1 block text-xs text-amber">{errors.message}</span>}
      </label>
      {/* honeypot — hidden from people, tempting to bots */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input name="company_website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xs text-xs text-slate">Opens your own email app with the message filled in — nothing is stored or sent from this page.</p>
        <button type="submit" className="btn btn-primary">
          <Send size={15} /> Compose email
        </button>
      </div>
    </form>
  );
}
