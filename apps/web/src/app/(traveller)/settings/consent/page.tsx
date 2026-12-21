import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/app-navigation";
import { SettingsShell } from "@/features/account/profile-form";
import {
  ConsentHistoryPanel,
  RetentionPolicyOverview,
} from "@/features/privacy/data-export-request";

export const metadata: Metadata = {
  title: "Consent & retention — StayDrop",
  description:
    "Inspect recorded consent history and StayDrop data retention categories.",
};

export default function SettingsConsentPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Overview", href: "/dashboard" },
          { label: "Settings", href: "/settings/profile" },
          { label: "Consent & retention" },
        ]}
      />

      <header className="space-y-1.5 border-b border-[var(--sd-border)] pb-5">
        <h1 className="font-serif text-3xl font-normal tracking-tight text-[var(--sd-ink)]">
          Consent & data retention
        </h1>
        <p className="max-w-2xl text-sm text-[var(--sd-muted)]">
          Review your recorded notification and privacy consent timestamps alongside
          how StayDrop categorises stored information.
        </p>
      </header>

      <SettingsShell>
        <ConsentHistoryPanel />
        <RetentionPolicyOverview />
      </SettingsShell>
    </div>
  );
}
