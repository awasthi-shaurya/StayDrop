import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/app-navigation";
import { AlertCentreWorkspace } from "@/features/alerts/alert-list";

export const metadata: Metadata = {
  title: "Price alerts — StayDrop",
  description:
    "Inspect verified Exact Match price-drop alerts, switching cost estimates, and notification delivery records.",
};

export default function TravellerAlertsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Overview", href: "/dashboard" },
          { label: "Price alerts" },
        ]}
      />

      <header className="space-y-1.5 border-b border-[var(--sd-border)] pb-5">
        <h1 className="font-serif text-3xl font-normal tracking-tight text-[var(--sd-ink)]">
          Alerts & notification centre
        </h1>
        <p className="max-w-2xl text-sm text-[var(--sd-muted)]">
          Deduplicated alerts for verified Exact Match rate drops and per-channel
          delivery activity. StayDrop never holds rooms or completes bookings on your
          behalf.
        </p>
      </header>

      <AlertCentreWorkspace />
    </div>
  );
}
