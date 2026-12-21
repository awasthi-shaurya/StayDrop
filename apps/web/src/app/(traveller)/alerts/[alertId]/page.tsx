import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/app-navigation";
import { AlertDetailRouteWorkspace } from "@/features/alerts/alert-detail";

export const metadata: Metadata = {
  title: "Alert detail — StayDrop",
  description:
    "Review observed lower rate, gross and estimated net savings, freshness status, and authorised provider link.",
};

export default async function TravellerAlertDetailPage({
  params,
}: {
  params: Promise<{ alertId: string }>;
}) {
  const { alertId } = await params;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Overview", href: "/dashboard" },
          { label: "Price alerts", href: "/alerts" },
          { label: "Alert detail" },
        ]}
      />

      <header className="space-y-1.5 border-b border-[var(--sd-border)] pb-5">
        <h1 className="font-serif text-3xl font-normal tracking-tight text-[var(--sd-ink)]">
          Verified alert details
        </h1>
        <p className="max-w-2xl text-sm text-[var(--sd-muted)]">
          Compare original vs observed totals, review switching cost estimates, and open
          the provider offer via an authorised redirect.
        </p>
      </header>

      <AlertDetailRouteWorkspace alertId={alertId} />
    </div>
  );
}
