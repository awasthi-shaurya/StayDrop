import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/app-navigation";
import { BookingImportWorkspace } from "@/features/booking-intake/booking-confirmation-summary";

export const metadata: Metadata = {
  title: "Import reservation PDF — StayDrop",
  description:
    "Privately upload a confirmation PDF to review extracted stay terms before confirming.",
};

export default function PdfBookingIntakePage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "My bookings", href: "/bookings" },
          { label: "Upload PDF confirmation" },
        ]}
      />

      <header className="space-y-2 border-b border-[var(--sd-border)] pb-5">
        <h1 className="font-serif text-3xl font-normal tracking-tight text-[var(--sd-ink)]">
          Upload a private confirmation PDF
        </h1>
        <p className="max-w-2xl text-sm text-[var(--sd-muted)]">
          Your confirmation PDF is stored privately and checked only after you review
          and confirm each extracted field.
        </p>
      </header>

      <BookingImportWorkspace initialTab="pdf" />
    </div>
  );
}
