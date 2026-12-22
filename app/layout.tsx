import type { Metadata, Viewport } from "next";
import { Cinzel, Inter, JetBrains_Mono, Pacifico, Space_Grotesk } from "next/font/google";
import "./globals.css";

const display = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"] });
const body = Inter({ variable: "--font-inter", subsets: ["latin"] });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });
const neon = Pacifico({ variable: "--font-neon", weight: "400", subsets: ["latin"] });
const sign = Cinzel({ variable: "--font-sign", subsets: ["latin"] }); // Roman inscription capitals

export const metadata: Metadata = {
  title: "Mumin Bashir — Cloud and Platform Engineer",
  description:
    "Cloud and Platform Engineer building reliable cloud infrastructure, automated delivery systems and observable platforms across AWS and GCP. An interactive 3D engineering portfolio.",
};

export const viewport: Viewport = {
  themeColor: "#0B1118",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable} ${neon.variable} ${sign.variable} antialiased`}>
      <body>
        <a href="#main" className="sr-only-focusable fixed left-4 top-4 z-[100] rounded-lg bg-signal px-4 py-2 font-semibold text-void">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
