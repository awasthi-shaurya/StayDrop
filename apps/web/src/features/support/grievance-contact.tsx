import { Mail, ShieldCheck } from "lucide-react";

export function GrievanceContact() {
  return (
    <section
      aria-label="Support and grievance contact"
      className="space-y-4 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-[var(--sd-shadow-xs)]"
    >
      <div className="flex items-center gap-2 border-b border-[var(--sd-border)] pb-3.5">
        <ShieldCheck className="h-4 w-4 text-[var(--sd-teal)]" aria-hidden="true" />
        <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
          Support & privacy grievance contact
        </h2>
      </div>

      <div className="space-y-3 text-sm text-[var(--sd-ink)]">
        <p className="text-xs leading-relaxed text-[var(--sd-muted)]">
          StayDrop operates as an independent price-comparison and post-booking monitoring
          tool for hotels in India. StayDrop does not sell rooms, process payments, or
          modify bookings on your behalf—contact your booking provider directly for
          check-in changes or refunds.
        </p>

        <div className="flex items-start gap-2.5 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-3.5 text-xs">
          <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sd-teal)]" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold text-[var(--sd-ink)]">
              Pilot Support & Privacy Grievance Desk
            </p>
            <p className="font-mono text-[var(--sd-teal)]">support@staydrop.in</p>
            <p className="text-[var(--sd-muted)]">
              Include your masked booking reference or export/deletion request ID—never
              email booking passwords, cookies, or payment card numbers.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
