/**
 * Fixed command registry for the portfolio terminal.
 *
 * SAFETY: this is NOT a shell. Input is sanitised and matched against the
 * commands below; nothing is ever executed, evaluated or sent anywhere.
 */
import { about, education, experience, interests, profile, projects, skillGroups, type PanelId } from "@/lib/content";

export type Seg =
  | string
  | {
      t: string;
      c?: "accent" | "muted" | "warn" | "blue" | "mint" | "bold";
      href?: string;
      panel?: PanelId;
      project?: string;
      cmd?: string;
      action?: "resume" | "copy-email";
    };
export type Line = Seg[];

export type Result = { lines: Line[]; clear?: boolean; action?: "resume" | "exit" };

const pad = (s: string, n: number) => (s.length >= n ? s + "  " : s + " ".repeat(n - s.length));

export const HELP_ROWS: [string, string][] = [
  ["about", "Who I am"],
  ["experience", "Professional experience"],
  ["projects", "Selected engineering projects"],
  ["skills", "Technical skills"],
  ["education", "Academic background"],
  ["stack", "Technology stack"],
  ["philosophy", "SRE / platform engineering approach"],
  ["contact", "Contact details"],
  ["resume", "Open or download resume"],
  ["clear", "Clear terminal"],
  ["exit", "Close terminal, back to the room"],
  ["help", "Show commands"],
];

/** Every completable command (Tab completes these names only). */
export const COMMANDS = [
  ...HELP_ROWS.map(([c]) => c),
  "projects --all",
  "whoami",
  "pwd",
  "ls",
  "cat about.txt",
  "cat projects.txt",
];

const REAL_CLIS = [
  "sudo", "rm", "kubectl", "k", "terraform", "tf", "aws", "gcloud", "gsutil", "az", "docker", "helm", "argocd",
  "ssh", "scp", "curl", "wget", "git", "npm", "npx", "yarn", "pnpm", "node", "python", "python3", "pip", "go",
  "bash", "sh", "zsh", "fish", "powershell", "pwsh", "cmd", "vim", "vi", "nano", "emacs", "top", "htop", "ps",
  "kill", "echo", "mkdir", "touch", "chmod", "chown", "mv", "cp", "apt", "apt-get", "brew", "yum", "dnf",
  "systemctl", "service", "eval", "exec", "export", "env", "printenv", "nc", "netcat", "nmap", "ping",
  "dig", "nslookup", "less", "more", "grep", "awk", "sed", "find", "tail", "head", "make", "eksctl", "k9s",
  "pulumi", "ansible", "jenkins", "prefect", "psql", "mongo", "mongosh", "redis-cli", "reboot", "shutdown",
];

export function sanitise(raw: string) {
  return raw
    .replace(/[^\x20-\x7E]/g, "") // printable ASCII only
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

export function complete(partial: string): string[] {
  const p = sanitise(partial).toLowerCase();
  if (!p) return [];
  return COMMANDS.filter((c) => c.startsWith(p));
}

const blank: Line = [""];

function helpLines(): Line[] {
  return [
    [{ t: "Welcome to Mumin's engineering portfolio.", c: "bold" }],
    ["Explore experience, projects, skills and contact details."],
    blank,
    ...HELP_ROWS.map(([c, d]) => [{ t: pad(c, 12), c: "accent" as const, cmd: c }, { t: d, c: "muted" as const }]),
    blank,
    [{ t: "Also try: ", c: "muted" }, { t: "projects --all", c: "blue", cmd: "projects --all" }, "  ", { t: "whoami", c: "blue", cmd: "whoami" }, "  ", { t: "ls", c: "blue", cmd: "ls" }, "  ", { t: "cat about.txt", c: "blue", cmd: "cat about.txt" }],
  ];
}

function aboutLines(): Line[] {
  return about.terminal.map((l) => [l]);
}

function experienceLines(): Line[] {
  const out: Line[] = [];
  for (const e of experience) out.push([{ t: pad(e.company, 22), c: "accent" }, pad(e.role, 28), { t: e.dates, c: "muted" }]);
  out.push(blank);
  for (const e of experience) {
    out.push([{ t: `${e.role} — ${e.company}`, c: "bold" }, { t: `  ${e.dates} · ${e.location}`, c: "muted" }]);
    for (const p of e.points) out.push([{ t: "  • ", c: "mint" }, p]);
    out.push(blank);
  }
  out.push([{ t: "→ open the career board", c: "blue", panel: "experience" }]);
  return out;
}

function projectsLines(all: boolean): Line[] {
  const out: Line[] = [];
  projects.forEach((p, i) => {
    out.push([`${i + 1}. `, { t: p.title, c: "accent", project: p.id }]);
    if (all) {
      out.push([{ t: "   ", c: "muted" }, p.contribution]);
      out.push([{ t: "   stack: ", c: "muted" }, { t: p.tech.join(" · "), c: "blue" }]);
      out.push(blank);
    }
  });
  if (!all) out.push(blank, [{ t: "Tip: ", c: "muted" }, { t: "projects --all", c: "blue", cmd: "projects --all" }, { t: " for details, or click a project name.", c: "muted" }]);
  return out;
}

function skillsLines(): Line[] {
  return skillGroups.map((g) => [{ t: pad(g.label, 30), c: "accent" }, g.items.join(", ")]);
}

function stackLines(): Line[] {
  const short: Record<string, string> = {
    cloud: "cloud",
    iac: "iac",
    cicd: "ci/cd",
    containers: "containers",
    sre: "observability",
    data: "data",
    lang: "languages",
    app: "app-dev",
    db: "db/tools",
  };
  return skillGroups.map((g) => [{ t: pad(`[${short[g.id]}]`, 16), c: "mint" }, { t: g.items.join(" · "), c: "muted" }]);
}

function educationLines(): Line[] {
  return [
    [{ t: education.school, c: "bold" }],
    [`${education.degree} | ${education.dates}`],
    [`GPA: ${education.gpa}`],
    blank,
    [{ t: "coursework: ", c: "muted" }, education.coursework.join(", ")],
  ];
}

function contactLines(): Line[] {
  const out: Line[] = [[{ t: profile.email, c: "accent", href: `mailto:${profile.email}` }, "  ", { t: "[copy]", c: "blue", action: "copy-email" }]];
  if (profile.showPhone) out.push([{ t: profile.phone, href: `tel:${profile.phone.replace(/\s/g, "")}` }]);
  out.push(profile.linkedin ? ["LinkedIn: ", { t: profile.linkedin, c: "blue", href: profile.linkedin }] : ["LinkedIn: ", { t: "[insert full URL]", c: "muted" }]);
  out.push(profile.github ? ["GitHub:   ", { t: profile.github, c: "blue", href: profile.github }] : ["GitHub:   ", { t: "[insert full URL]", c: "muted" }]);
  return out;
}

export function run(raw: string): Result {
  const input = sanitise(raw);
  const lower = input.toLowerCase();
  if (!input) return { lines: [] };

  switch (lower) {
    case "help":
    case "?":
    case "man":
      return { lines: helpLines() };
    case "about":
    case "cat about.txt":
      return { lines: aboutLines() };
    case "experience":
      return { lines: experienceLines() };
    case "projects":
    case "cat projects.txt":
      return { lines: lower === "projects" ? projectsLines(false) : projectsLines(true) };
    case "projects --all":
    case "projects -a":
      return { lines: projectsLines(true) };
    case "skills":
      return { lines: skillsLines() };
    case "stack":
      return { lines: stackLines() };
    case "education":
      return { lines: educationLines() };
    case "philosophy":
      return { lines: [...about.philosophy.map((l) => [l]), [""], [{ t: "direction: ", c: "muted" }, interests.copy]] };
    case "exit":
    case "logout":
    case "quit":
      return { lines: [], action: "exit" };
    case "contact":
      return { lines: contactLines() };
    case "resume":
      return { lines: [[{ t: "Opening resume…", c: "muted" }, " ", { t: profile.resumePath, c: "blue", action: "resume" }]], action: "resume" };
    case "clear":
    case "cls":
      return { lines: [], clear: true };
    case "whoami":
      return { lines: [[{ t: `${profile.name} — ${profile.role}`, c: "accent" }]] };
    case "pwd":
      return { lines: [["/home/mumin/portfolio"]] };
    case "ls":
    case "ls -la":
    case "ls -l":
    case "dir":
      return {
        lines: [
          [
            { t: "experience/", c: "blue", cmd: "experience" }, "  ",
            { t: "projects/", c: "blue", cmd: "projects" }, "  ",
            { t: "skills/", c: "blue", cmd: "skills" }, "  ",
            { t: "education/", c: "blue", cmd: "education" }, "  ",
            { t: "about.txt", cmd: "cat about.txt" }, "  ",
            { t: "projects.txt", cmd: "cat projects.txt" },
          ],
        ],
      };
  }

  const first = lower.split(" ")[0];
  if (first === "cd") {
    const target = lower.slice(3).replace(/\/$/, "");
    if (["experience", "projects", "skills", "education"].includes(target)) {
      return { lines: [[{ t: "This is a virtual folder — showing its contents:", c: "muted" }], ...run(target).lines] };
    }
    return { lines: [[{ t: "/home/mumin/portfolio", c: "muted" }, " — it's a single page, nothing to cd into. Try ", { t: "ls", c: "accent", cmd: "ls" }]] };
  }
  if (first === "cat") {
    return { lines: [[{ t: `cat: ${input.slice(4)}: no such file. `, c: "warn" }, "Available: ", { t: "about.txt", c: "accent", cmd: "cat about.txt" }, ", ", { t: "projects.txt", c: "accent", cmd: "cat projects.txt" }]] };
  }
  if (REAL_CLIS.includes(first) || /[|;&`$<>]/.test(input)) {
    return {
      lines: [
        [{ t: `${first}: `, c: "warn" }, "this is a portfolio demo terminal, not a real shell."],
        [{ t: "Nothing is executed, and it is not connected to AWS, GCP, Kubernetes or any production system.", c: "muted" }],
        ["Try ", { t: "skills", c: "accent", cmd: "skills" }, " or ", { t: "projects", c: "accent", cmd: "projects" }, " to see how I work with these tools."],
      ],
    };
  }
  const suggestion = COMMANDS.find((c) => c.startsWith(first.slice(0, 3)));
  return {
    lines: [
      [{ t: `command not found: ${input}`, c: "warn" }],
      suggestion
        ? ["Did you mean ", { t: suggestion, c: "accent", cmd: suggestion }, "? Type ", { t: "help", c: "accent", cmd: "help" }, " to see all commands."]
        : ["Type ", { t: "help", c: "accent", cmd: "help" }, " to see available commands."],
    ],
  };
}
