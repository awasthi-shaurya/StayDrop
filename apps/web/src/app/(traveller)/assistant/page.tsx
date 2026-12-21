import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/app-navigation";
import { AssistantPanel } from "@/features/assistant/assistant-panel";

export const metadata: Metadata = {
  title: "Reservation assistant — StayDrop",
  description:
    "Post-pilot (P1) grounded reservation assistant limited to your recorded StayDrop stays.",
};

export default function AssistantPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Overview", href: "/dashboard" },
          { label: "Assistant" },
        ]}
      />

      <header className="space-y-1.5 border-b border-[var(--sd-border)] pb-5">
        <h1 className="font-serif text-3xl font-normal tracking-tight text-[var(--sd-ink)]">
          Reservation Q&amp;A assistant
        </h1>
        <p className="max-w-2xl text-sm text-[var(--sd-muted)]">
          When enabled, answers are grounded strictly in your imported stays and stored
          provider observations.
        </p>
      </header>

      <AssistantPanel />
    </div>
  );
}
