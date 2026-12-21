import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/app-navigation";
import { SettingsShell } from "@/features/account/profile-form";
import { AccountDeletionRequest } from "@/features/privacy/account-deletion-request";

export const metadata: Metadata = {
  title: "Delete account — StayDrop",
  description:
    "Request permanent StayDrop account deletion with explicit confirmation.",
};

export default function PrivacyDeletePage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Overview", href: "/dashboard" },
          { label: "Settings", href: "/settings/profile" },
          { label: "Delete account" },
        ]}
      />

      <header className="space-y-1.5 border-b border-[var(--sd-border)] pb-5">
        <h1 className="font-serif text-3xl font-normal tracking-tight text-[var(--sd-ink)]">
          Account deletion
        </h1>
        <p className="max-w-2xl text-sm text-[var(--sd-muted)]">
          Permanently stop all monitoring and remove your StayDrop workspace after
          reviewing the deletion consequences below.
        </p>
      </header>

      <SettingsShell>
        <AccountDeletionRequest />
      </SettingsShell>
    </div>
  );
}
