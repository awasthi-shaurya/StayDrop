import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--sd-border)] bg-[var(--sd-paper)] text-[var(--sd-ink)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-xl space-y-2">
          <p className="font-serif text-lg text-[var(--sd-ink)]">StayDrop</p>
          <p className="text-xs leading-relaxed text-[var(--sd-muted)]">
            StayDrop does not sell hotels, collect payment, or create or cancel reservations.
            All bookings and checkouts happen directly with the external provider. Rate
            comparison and monitoring cover hotels in India only and depend on authorised
            source availability.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <Link
            href="/how-it-works"
            className="text-[var(--sd-ink)] underline-offset-4 hover:text-[var(--sd-teal)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)]"
          >
            How it works
          </Link>
          <Link
            href="/coverage"
            className="text-[var(--sd-ink)] underline-offset-4 hover:text-[var(--sd-teal)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)]"
          >
            Coverage
          </Link>
          <Link
            href="/privacy"
            className="text-[var(--sd-ink)] underline-offset-4 hover:text-[var(--sd-teal)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)]"
          >
            Privacy
          </Link>
          <Link
            href="/terms"
            className="text-[var(--sd-ink)] underline-offset-4 hover:text-[var(--sd-teal)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)]"
          >
            Terms
          </Link>
          <Link
            href="/support"
            className="text-[var(--sd-ink)] underline-offset-4 hover:text-[var(--sd-teal)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)]"
          >
            Support
          </Link>
        </nav>
      </div>
    </footer>
  );
}
