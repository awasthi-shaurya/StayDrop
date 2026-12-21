import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/app-navigation";
import { SettingsShell } from "@/features/account/profile-form";
import { DataExportRequest } from "@/features/privacy/data-export-request";

export const metadata: Metadata = {
  title: "Export data — StayDrop",
  description: "Request an export of your StayDrop reservation and observation data.",
};

export default function PrivacyExportPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Overview", href: "/dashboard" },
          { label: "Settings", href: "/settings/profile" },
          { label: "Export data" },
        ]}
      />

      <header className="space-y-1.5 border-b border-[var(--sd-border)] pb-5">
        <h1 className="font-serif text-3xl font-normal tracking-tight text-[var(--sd-ink)]">
          Privacy & data export
        </h1>
        <p className="max-w-2xl text-sm text-[var(--sd-muted)]">
          Request an export of your account records and inspect how StayDrop handles
          each category of reservation data.
        </p>
      </header>

      <SettingsShell>
        <DataExportRequest />
      </SettingsShell>
    </div>
  );
}
