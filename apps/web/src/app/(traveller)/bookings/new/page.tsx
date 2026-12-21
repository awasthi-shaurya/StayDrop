import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/app-navigation";
import { BookingImportWorkspace } from "@/features/booking-intake/booking-confirmation-summary";

export const metadata: Metadata = {
  title: "Add a reservation — StayDrop",
  description:
    "Import an existing India hotel reservation by public confirmation URL or private PDF for review and price monitoring eligibility.",
};

export default function NewBookingPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "My bookings", href: "/bookings" },
          { label: "Add reservation" },
        ]}
      />

      <header className="space-y-2 border-b border-[var(--sd-border)] pb-5">
        <h1 className="font-serif text-3xl font-normal tracking-tight text-[var(--sd-ink)]">
          Add an existing hotel reservation
        </h1>
        <p className="max-w-2xl text-sm text-[var(--sd-muted)]">
          Import a confirmation link or upload your booking PDF privately. Review every
          extracted field before saving—monitoring starts only after confirmation and
          only when an authorised India source is available.
        </p>
      </header>

      <BookingImportWorkspace initialTab="url" />
    </div>
  );
}
