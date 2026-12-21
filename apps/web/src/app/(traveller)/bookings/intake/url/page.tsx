import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/app-navigation";
import { BookingImportWorkspace } from "@/features/booking-intake/booking-confirmation-summary";

export const metadata: Metadata = {
  title: "Import reservation by URL — StayDrop",
  description:
    "Submit a public HTTPS hotel booking link to extract and confirm stay details.",
};

export default function UrlBookingIntakePage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "My bookings", href: "/bookings" },
          { label: "Import via URL" },
        ]}
      />

      <header className="space-y-2 border-b border-[var(--sd-border)] pb-5">
        <h1 className="font-serif text-3xl font-normal tracking-tight text-[var(--sd-ink)]">
          Import reservation from booking URL
        </h1>
        <p className="max-w-2xl text-sm text-[var(--sd-muted)]">
          Only public HTTPS confirmation links are accepted. StayDrop never asks for your
          booking password, cookies, or payment card details.
        </p>
      </header>

      <BookingImportWorkspace initialTab="url" />
    </div>
  );
}
