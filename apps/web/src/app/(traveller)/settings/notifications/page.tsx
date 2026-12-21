import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/app-navigation";
import { SettingsShell } from "@/features/account/profile-form";
import { NotificationPreferencesWorkspace } from "@/features/notifications/notification-preferences-form";

export const metadata: Metadata = {
  title: "Notification preferences — StayDrop",
  description:
    "Configure email, in-app, and explicit consent-based WhatsApp verified price-drop notifications.",
};

export default function SettingsNotificationsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Overview", href: "/dashboard" },
          { label: "Settings", href: "/settings/profile" },
          { label: "Notifications" },
        ]}
      />

      <header className="space-y-1.5 border-b border-[var(--sd-border)] pb-5">
        <h1 className="font-serif text-3xl font-normal tracking-tight text-[var(--sd-ink)]">
          Notification preferences
        </h1>
        <p className="max-w-2xl text-sm text-[var(--sd-muted)]">
          Control each delivery channel independently. WhatsApp alerts remain off unless
          you confirm explicit opt-in consent.
        </p>
      </header>

      <SettingsShell>
        <NotificationPreferencesWorkspace />
      </SettingsShell>
    </div>
  );
}
