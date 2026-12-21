import type { Metadata } from "next";
import { AssistantPanel } from "@/features/assistant/assistant-panel";
import { GrievanceContact } from "@/features/support/grievance-contact";
import { SupportRequestForm } from "@/features/support/support-request-form";

export const metadata: Metadata = {
  title: "Support — StayDrop",
  description:
    "Contact StayDrop support or privacy grievance desk regarding your India hotel searches, reservations, or alerts.",
};

export default function PublicSupportPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <header className="space-y-3 border-b border-[var(--sd-border)] pb-6">
        <h1 className="font-serif text-4xl font-normal tracking-tight text-[var(--sd-ink)]">
          Support &amp; grievances
        </h1>
        <p className="max-w-2xl text-base text-[var(--sd-muted)]">
          Questions about reservation extraction, Exact Match checks, WhatsApp
          notifications, or data deletion.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <GrievanceContact />
        <SupportRequestForm />
      </div>

      <AssistantPanel hideWhenDisabled />
    </div>
  );
}
