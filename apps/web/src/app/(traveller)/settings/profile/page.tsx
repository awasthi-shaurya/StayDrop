import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/app-navigation";
import {
  ProfileAndSecurityWorkspace,
  SettingsShell,
} from "@/features/account/profile-form";

export const metadata: Metadata = {
  title: "Profile & security — StayDrop",
  description:
    "Manage your StayDrop profile, optional E.164 WhatsApp phone number, password recovery, and session security.",
};

export default function SettingsProfilePage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Overview", href: "/dashboard" },
          { label: "Settings", href: "/settings/profile" },
          { label: "Profile & security" },
        ]}
      />

      <header className="space-y-1.5 border-b border-[var(--sd-border)] pb-5">
        <h1 className="font-serif text-3xl font-normal tracking-tight text-[var(--sd-ink)]">
          Account & privacy settings
        </h1>
        <p className="max-w-2xl text-sm text-[var(--sd-muted)]">
          Update your display name, configure an optional phone number for WhatsApp
          alerts, and manage session security.
        </p>
      </header>

      <SettingsShell>
        <ProfileAndSecurityWorkspace />
      </SettingsShell>
    </div>
  );
}
