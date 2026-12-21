import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/app-navigation";
import { DashboardOverview } from "@/features/monitoring/monitoring-status";

export const metadata: Metadata = {
  title: "Overview — StayDrop",
  description:
    "Monitor confirmed India hotel stays, verified price-drop opportunities, and authorised provider coverage.",
};

export default function TravellerDashboardPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Overview" }]} />

      <header className="space-y-1.5 border-b border-[var(--sd-border)] pb-5">
        <h1 className="font-serif text-3xl font-normal tracking-tight text-[var(--sd-ink)]">
          Travel-intelligence overview
        </h1>
        <p className="max-w-2xl text-sm text-[var(--sd-muted)]">
          Track confirmed reservations, inspect provider check outcomes, and review
          Potential, Verified, and Realised savings without combining states.
        </p>
      </header>

      <DashboardOverview />
    </div>
  );
}
