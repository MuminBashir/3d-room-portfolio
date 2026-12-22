/**
 * All portfolio content lives here. Everything is taken from the design script
 * (resume-derived). Do not invent metrics, links or claims — leave a field empty
 * and the UI will show it as "pending" instead.
 */

export const profile = {
  name: "Mumin Bashir",
  fullName: "Mumin Bashir Baba",
  initials: "MB",
  role: "Cloud and Platform Engineer",
  eyebrow: "CLOUD & PLATFORM ENGINEER / AWS · GCP · KUBERNETES",
  headline: "Building systems that stay reliable.",
  body:
    "I build and run cloud platforms across AWS and GCP — Kubernetes, infrastructure as code, CI/CD and observability — so production systems stay dependable and easy to operate.",
  location: "Jammu & Kashmir, India",
  workMode: "Hybrid · mostly remote",
  positioning:
    "Cloud and Platform Engineer building reliable cloud infrastructure, automated delivery systems and observable platforms across AWS and GCP.",
  email: "belikemumin@gmail.com",
  phone: "+91 95965 45300",
  /** Decide whether to publish the phone number publicly. */
  showPhone: true,
  /** Resume lists LinkedIn / GitHub — insert the full verified URLs here. */
  linkedin: "https://www.linkedin.com/in/mumin-bashir/",
  github: "https://www.github.com/MuminBashir",
  /** Drop the final public PDF at public/resume/mumin-bashir-resume.pdf */
  resumePath: "/resume/mumin-bashir-resume.pdf",
};

export const about = {
  copy:
    "Cloud and Platform Engineer with three years of experience designing, automating and operating production infrastructure on AWS and GCP. I run and scale Kubernetes workloads, orchestrate data pipelines with Prefect, and build CI/CD and infrastructure as code with AWS CodeBuild and Terraform. I design GitOps-driven delivery, keep cloud spend efficient through cost-anomaly analysis and optimisation, and share on-call ownership of production systems. Today my focus is platform engineering: building internal developer platforms that make the reliable path the easiest one for engineering teams.",
  /** Paragraphs for the card on the back of the portrait. */
  portrait: [
    "Cloud and Platform Engineer with three years of experience designing, automating and operating production infrastructure on AWS and GCP.",
    "I run and scale Kubernetes workloads, orchestrate data pipelines with Prefect, and build CI/CD and infrastructure as code with AWS CodeBuild and Terraform.",
    "I design GitOps-driven delivery, keep cloud spend efficient through cost-anomaly analysis and optimisation, and share on-call ownership of production systems.",
    "Today my focus is platform engineering: building internal developer platforms that make the reliable path the easiest one for engineering teams.",
  ],
  terminal: [
    "Cloud and Platform Engineer with 3 years of experience across cloud",
    "infrastructure, CI/CD, application development and production operations.",
    "Focused on reliable cloud platforms and interested in Platform Engineering.",
  ],
  understand: [
    "Support for multi-cloud AWS and GCP environments, Kubernetes workloads, IAM, deployments and production troubleshooting.",
    "Terraform, CloudFormation, AWS CodeBuild and reusable infrastructure / CI/CD workflows.",
    "Metrics, logs, custom alerts, Opsgenie integrations and cloud-cost investigations.",
    "A software-development foundation — application delivery as well as infrastructure.",
    "A growing focus on Platform Engineering and internal developer platforms.",
  ],
  pillars: [
    {
      id: "reliability",
      label: "Reliability",
      text: "Production systems that stay dependable: Kubernetes workloads, deployments and hands-on production troubleshooting across AWS and GCP.",
    },
    {
      id: "automation",
      label: "Automation",
      text: "Repeatable delivery through infrastructure as code (Terraform, CloudFormation) and standardised CI/CD workflows such as AWS CodeBuild.",
    },
    {
      id: "observability",
      label: "Observability",
      text: "Understanding systems through metrics, logs and custom alert conditions, routed to the right people with Opsgenie integrations.",
    },
  ] as const,
  careerFocus: ["SRE", "Platform Engineering", "Internal Developer Platforms"],
  philosophy: [
    "Reliability is a product feature. I aim for systems that are observable,",
    "reproducible and boring to operate: infrastructure as code, standardised",
    "delivery pipelines, clear alerts with owners, and cost that can be explained.",
    "The next step is platform engineering — golden paths and internal developer",
    "platforms that make the reliable way the easy way for engineering teams.",
  ],
};

export type Experience = {
  id: string;
  role: string;
  company: string;
  dates: string;
  location: string;
  visual: "cloud" | "pipeline" | "vehicle";
  summary: string;
  points: string[];
  tech: string[];
};

export const experience: Experience[] = [
  {
    id: "aqfer",
    role: "Site Reliability Engineer",
    company: "Aqfer",
    dates: "Aug 2026 – Present",
    location: "Jammu & Kashmir, India · Hybrid",
    visual: "cloud",
    summary: "Multi-cloud reliability, Kubernetes workloads, CI/CD standardisation and monitoring.",
    points: [
      "Multi-cloud AWS / GCP support.",
      "Kubernetes workloads.",
      "Prefect pipelines on EKS.",
      "CI/CD standardisation with CodeBuild, CloudFormation and Terraform.",
      "Centralised monitoring and Opsgenie.",
      "Cost anomaly investigations.",
    ],
    tech: ["AWS", "GCP", "Kubernetes", "EKS", "Prefect", "AWS CodeBuild", "AWS CloudFormation", "Terraform", "Opsgenie"],
  },
  {
    id: "denada",
    role: "DevOps Engineer",
    company: "De Nada Tecnologia",
    dates: "May 2025 – Mar 2026",
    location: "New Delhi, India",
    visual: "pipeline",
    summary: "AWS deployments with Terraform, EKS and CI/CD, plus application delivery.",
    points: [
      "AWS deployments using Terraform, EKS and CI/CD.",
      "Applications using Next.js, Python and PostgreSQL.",
      "DigiLocker integrations and RBAC identity workflows.",
    ],
    tech: ["AWS", "Terraform", "EKS", "Next.js", "Python", "PostgreSQL"],
  },
  {
    id: "cyberspark",
    role: "Software Developer",
    company: "CyberSpark",
    dates: "Dec 2023 – May 2025",
    location: "Kashmir, India",
    visual: "vehicle",
    summary: "Connectivity Suite — an enterprise autonomous-vehicle management platform.",
    points: [
      "Connectivity Suite, an enterprise autonomous-vehicle management platform.",
      "Angular modules for vehicle tracking, health monitoring and trip planning.",
    ],
    tech: ["Angular"],
  },
];

export type Project = {
  id: string;
  index: string;
  title: string;
  short: string;
  scene: "automation" | "cost" | "saas";
  sceneCaption: string;
  context: string;
  contribution: string;
  architecture: string[];
  tech: string[];
  evidence: string;
  disclosure: string;
  /** Placeholder photos (Lorem Picsum, free to use) — replace with real screenshots/diagrams. */
  images: { src: string; caption: string }[];
  /** Dummy links for now — replace with real public URLs when approved. */
  links: { label: string; href: string }[];
};

const pic = (seed: string) => `https://picsum.photos/seed/${seed}/800/520`;

const NO_EVIDENCE =
  "Images and links here are placeholders for now — real screenshots, diagrams and public URLs will replace them once supplied and approved for disclosure.";

export const projects: Project[] = [
  {
    id: "multicloud",
    index: "01",
    title: "Multi-Cloud Monitoring and Infrastructure Automation",
    short:
      "Go-based tool translating standardised YAML configurations into AWS CloudFormation and Terraform, plus centralised AWS / GCP monitoring.",
    scene: "automation",
    sceneCaption: "Two cloud environments connected by an automation engine. YAML flows into infrastructure blocks; telemetry converges into a monitoring panel.",
    context:
      "Standardising how infrastructure is defined across AWS and GCP, and centralising how both clouds are monitored.",
    contribution:
      "Go-based tool that translates standardised YAML configurations into AWS CloudFormation and Terraform definitions; centralised AWS / GCP monitoring with metrics, logs, custom alert conditions and Opsgenie integrations.",
    architecture: ["Standardised YAML config", "Go translation tool", "AWS CloudFormation / Terraform definitions", "AWS + GCP metrics & logs", "Custom alert conditions → Opsgenie"],
    tech: ["Go", "AWS CloudFormation", "Terraform", "AWS", "GCP", "Opsgenie"],
    evidence: NO_EVIDENCE,
    disclosure: "Client-specific and proprietary details are kept high-level.",
    images: [
      { src: pic("mb-multicloud-1"), caption: "Placeholder — architecture diagram" },
      { src: pic("mb-multicloud-2"), caption: "Placeholder — monitoring dashboard" },
    ],
    links: [
      { label: "Live demo", href: "https://example.com/multi-cloud-monitoring" },
      { label: "Repository", href: "https://example.com/multi-cloud-monitoring/repo" },
    ],
  },
  {
    id: "cost",
    index: "02",
    title: "Cloud Cost Analysis and Anomaly Investigation",
    short:
      "Correlating Kubernetes namespace-level utilisation with workload activity and monitoring data to identify potential cost drivers.",
    scene: "cost",
    sceneCaption: "A Kubernetes cluster with a highlighted namespace; resource bars and telemetry feed into a cost-analysis lens.",
    context: "Investigating cloud cost anomalies and understanding what drives resource consumption.",
    contribution:
      "Correlates Kubernetes namespace-level utilisation with workload activity and monitoring data; analyses resource consumption to identify potential cost drivers.",
    architecture: ["Namespace-level utilisation", "Workload activity", "Monitoring data", "Correlation & analysis", "Potential cost drivers"],
    tech: ["Kubernetes"],
    evidence: NO_EVIDENCE,
    disclosure: "No cost figures are shown — none have been supplied or approved for publication.",
    images: [
      { src: pic("mb-cost-1"), caption: "Placeholder — namespace utilisation" },
      { src: pic("mb-cost-2"), caption: "Placeholder — cost-driver analysis" },
    ],
    links: [
      { label: "Write-up", href: "https://example.com/cloud-cost-analysis" },
      { label: "Repository", href: "https://example.com/cloud-cost-analysis/repo" },
    ],
  },
  {
    id: "faciliti",
    index: "03",
    title: "FACILITI — Facility Management SaaS",
    short:
      "Multi-tenant SaaS on AWS using EKS, Docker and Terraform, with GitOps delivery and Prometheus / Grafana monitoring.",
    scene: "saas",
    sceneCaption: "Pipeline → container registry → Kubernetes cluster → monitoring dashboard.",
    context: "A multi-tenant facility-management SaaS platform running on AWS.",
    contribution:
      "Multi-tenant SaaS on AWS using EKS, Docker and Terraform; CI/CD / GitOps using GitHub Actions, Helm and ArgoCD; Prometheus and Grafana monitoring.",
    architecture: ["GitHub Actions pipeline", "Container images (Docker)", "Helm + ArgoCD (GitOps)", "EKS cluster on AWS (Terraform)", "Prometheus + Grafana"],
    tech: ["AWS", "EKS", "Docker", "Terraform", "GitHub Actions", "Helm", "ArgoCD", "GitOps", "Prometheus", "Grafana"],
    evidence: NO_EVIDENCE,
    disclosure: "Architecture shown only at the level described in the resume.",
    images: [
      { src: pic("mb-faciliti-1"), caption: "Placeholder — app screenshot" },
      { src: pic("mb-faciliti-2"), caption: "Placeholder — GitOps pipeline" },
    ],
    links: [
      { label: "Live demo", href: "https://example.com/faciliti" },
      { label: "Repository", href: "https://example.com/faciliti/repo" },
    ],
  },
];

export type SkillGroup = { id: string; label: string; items: string[] };

export const skillGroups: SkillGroup[] = [
  { id: "cloud", label: "Cloud", items: ["AWS", "GCP"] },
  { id: "iac", label: "Infrastructure as Code", items: ["Terraform", "AWS CloudFormation", "GCP Infrastructure Manager", "Pulumi"] },
  { id: "cicd", label: "CI/CD", items: ["AWS CodeBuild", "GitHub Actions", "Jenkins", "GitOps"] },
  { id: "containers", label: "Containers and orchestration", items: ["Docker", "Kubernetes", "EKS", "GKE", "Helm", "ArgoCD", "Amazon ECR"] },
  { id: "sre", label: "SRE and observability", items: ["Prometheus", "Grafana", "Loki", "Google Cloud Monitoring", "CloudWatch", "Opsgenie"] },
  { id: "data", label: "Data infrastructure", items: ["Prefect", "S3", "Athena", "Glue", "DynamoDB", "BigQuery"] },
  { id: "lang", label: "Languages", items: ["Go", "Python", "Bash", "JavaScript"] },
  { id: "app", label: "Application development", items: ["Node.js", "FastAPI", "Next.js", "React", "Angular"] },
  { id: "db", label: "Databases and tools", items: ["PostgreSQL", "MongoDB", "Firebase", "Git", "Linux"] },
];

/** Neutral one-line descriptions of what each tool is (no proficiency claims). */
export const techInfo: Record<string, string> = {
  AWS: "Amazon Web Services — cloud platform.",
  GCP: "Google Cloud Platform — cloud platform.",
  Terraform: "Declarative infrastructure-as-code tool.",
  "AWS CloudFormation": "AWS-native infrastructure-as-code service.",
  "GCP Infrastructure Manager": "Google Cloud's managed Terraform-based IaC service.",
  Pulumi: "Infrastructure as code using general-purpose languages.",
  "AWS CodeBuild": "Managed build service for CI pipelines on AWS.",
  "GitHub Actions": "CI/CD workflows hosted on GitHub.",
  Jenkins: "Self-hosted automation / CI server.",
  GitOps: "Operating infrastructure and deployments from Git as the source of truth.",
  Docker: "Container image build and runtime tooling.",
  Kubernetes: "Container orchestration platform.",
  EKS: "Amazon Elastic Kubernetes Service.",
  GKE: "Google Kubernetes Engine.",
  Helm: "Package manager for Kubernetes applications.",
  ArgoCD: "GitOps continuous-delivery controller for Kubernetes.",
  "Amazon ECR": "AWS container image registry.",
  Prometheus: "Metrics collection and alerting toolkit.",
  Grafana: "Dashboards and visualisation for metrics and logs.",
  Loki: "Log aggregation system.",
  "Google Cloud Monitoring": "Metrics, dashboards and alerting for Google Cloud.",
  CloudWatch: "AWS metrics, logs and alarms.",
  Opsgenie: "Alerting and on-call management.",
  Prefect: "Workflow orchestration for data pipelines.",
  S3: "AWS object storage.",
  Athena: "Serverless SQL queries over data in S3.",
  Glue: "AWS data catalog and ETL service.",
  DynamoDB: "AWS managed NoSQL database.",
  BigQuery: "Google Cloud data warehouse.",
  Go: "Compiled language for tooling and services.",
  Python: "General-purpose language for automation and applications.",
  Bash: "Shell scripting.",
  JavaScript: "Language of the web platform.",
  "Node.js": "JavaScript runtime for servers and tooling.",
  FastAPI: "Python web framework for APIs.",
  "Next.js": "React framework for web applications.",
  React: "UI component library.",
  Angular: "TypeScript web application framework.",
  PostgreSQL: "Relational database.",
  MongoDB: "Document database.",
  Firebase: "Google app-development platform.",
  Git: "Distributed version control.",
  Linux: "Operating system for servers and workstations.",
};

/** Where a technology appears in the resume (experience roles + projects). */
export function techUsage(tech: string) {
  const roles = experience.filter((e) => e.tech.includes(tech));
  const projs = projects.filter((p) => p.tech.includes(tech));
  return { roles, projs };
}

export function groupOf(tech: string) {
  return skillGroups.find((g) => g.items.includes(tech));
}

export const education = {
  school: "University of Kashmir",
  degree: "B.Tech in Electronics",
  dates: "Dec 2020 – Nov 2024",
  gpa: "8.3 / 10.0",
  coursework: [
    "Data Structures and Algorithms",
    "Object-Oriented Programming",
    "Computer Networking",
    "Computer Architecture",
    "Embedded Systems",
  ],
};

export const interests = {
  copy:
    "I'm interested in the next layer of infrastructure engineering: platform engineering, reusable developer workflows and internal developer platforms that make reliable delivery easier for engineering teams.",
  blocks: ["Infrastructure", "Golden Paths", "Automation", "Observability", "Developer Experience"],
};

export const contact = {
  copy:
    "Have an infrastructure challenge, a platform engineering opportunity or an interesting project? I'd be happy to connect.",
};

/* ---------------- Room objects ---------------- */

export type PanelId = "terminal" | "projects" | "education" | "experience" | "skills" | "contact" | "about" | "figures";

export const roomObjects: { id: PanelId; label: string; object: string; hint: string }[] = [
  { id: "terminal", label: "Terminal", object: "Workstation PC", hint: "Explore with commands" },
  { id: "projects", label: "Projects", object: "Project folders", hint: "Three engineering projects" },
  { id: "experience", label: "Experience", object: "Career board", hint: "Roles and responsibilities" },
  { id: "skills", label: "Skills", object: "Server rack", hint: "Technology stack" },
  { id: "education", label: "Education", object: "Certificate shelves", hint: "Academic foundation" },
  { id: "about", label: "About", object: "Portrait", hint: "Who I am" },
  { id: "contact", label: "Contact", object: "Phone", hint: "Get in touch" },
];

/** Decor you can zoom into: labelled in the room, but kept out of the dock and shortcuts. */
export const decorObjects: { id: PanelId; label: string; object: string; hint: string }[] = [
  { id: "figures", label: "Figures", object: "Anime shelf", hint: "Take a closer look" },
];
