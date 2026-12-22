import type { Metadata } from "next";
import ContactPage from "@/components/ContactPage";

export const metadata: Metadata = {
  title: "Contact — Mumin Bashir",
  description: "Get in touch with Mumin Bashir, Cloud and Platform Engineer.",
};

export default function Page() {
  return <ContactPage />;
}
