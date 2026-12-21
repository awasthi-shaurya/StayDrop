import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Ban, Clock, ShieldCheck } from "lucide-react";
import { buttonVariants, cn } from "@staydrop/ui/typography";

export const metadata: Metadata = {
  title: "How StayDrop works",
  description:
    "How StayDrop compares Indian hotel offers before booking and monitors verified equivalent rates after booking.",
};

const JOURNEY_STEPS = [
  {
    step: "01",
    title: "Discover",
    summary:
      "Search a destination or hotel in India with exact stay dates, room count, adults, children, and required child ages.",
    detail:
      "StayDrop queries only enabled, authorised sources for Indian properties and surfaces per-source coverage so you know which platforms actually responded.",
  },
  {
    step: "02",
    title: "Compare",
    summary:
      "Review full-stay totals, taxes, mandatory fees, meal plans, cancellation rules, and payment terms side by side.",
    detail:
      "Equivalent offers are separated from offers with different terms or incomplete totals. A cheaper non-refundable rate is never presented as equal to a refundable booking.",
  },
  {
    step: "03",
    title: "Book externally",
    summary:
      "Open the selected offer on the provider's own website and finish your reservation directly with them.",
    detail:
      "StayDrop does not collect payment cards, hold inventory, or create reservations. The provider owns checkout, confirmation, and cancellation rules.",
  },
  {
    step: "04",
    title: "Monitor",
    summary:
      "Add your confirmed booking by URL or private PDF confirmation and confirm the extracted terms.",
    detail:
      "Eligible active bookings receive up to four scheduled price checks per 24 hours across authorised adapters, with full timestamped history.",
  },
  {
    step: "05",
    title: "Decide",
    summary:
      "Inspect any verified Exact Match alert, compare gross difference against known switching costs, and decide yourself.",
    detail:
      "StayDrop never cancels or rebooks automatically. You stay in control of every booking decision.",
  },
] as const;

const NEVER_DOES = [
  "Create, amend, or cancel hotel reservations on your behalf.",
  "Collect payment, store card numbers, or act as merchant of record.",
  "Ask for or store OTA usernames, passwords, or session cookies.",
  "Scrape protected websites, bypass anti-bot controls, or evade CAPTCHAs.",
  "Present stale quotes, failed checks, or incomplete taxes as verified savings.",
] as const;

export default function HowItWorksPage() {
  return (
    <div className="bg-[var(--sd-paper)] text-[var(--sd-ink)]">
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
        <p className="text-sm font-medium text-[var(--sd-teal)]">How StayDrop works</p>
        <h1 className="mt-3 font-serif text-4xl leading-tight font-normal tracking-tight text-[var(--sd-ink)] sm:text-5xl">
          Compare before you book. Keep checking after you book.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--sd-muted)]">
          StayDrop connects pre-booking rate comparison and post-booking price monitoring
          using one transparent comparison model for hotels located in India.
        </p>

        <div className="mt-7 flex flex-wrap gap-4">
          <Link
            href="/searches"
            className={cn(buttonVariants({ variant: "primary", size: "lg" }))}
          >
            <span>Explore India stays</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/sign-up"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
          >
            <span>Create free pilot account</span>
          </Link>
        </div>

        {/* Vertical Editorial Sequence */}
        <ol className="mt-14 space-y-8 border-t border-[var(--sd-border)] pt-10">
          {JOURNEY_STEPS.map((item) => (
            <li
              key={item.step}
              className="grid grid-cols-1 gap-3 border-b border-[var(--sd-border)] pb-8 sm:grid-cols-[5rem_1fr]"
            >
              <span className="font-mono text-sm font-semibold tabular-nums text-[var(--sd-terracotta-ink)]">
                {item.step}
              </span>
              <div className="space-y-2">
                <h2 className="font-serif text-2xl text-[var(--sd-ink)]">{item.title}</h2>
                <p className="text-sm font-medium text-[var(--sd-ink)]">{item.summary}</p>
                <p className="text-sm leading-relaxed text-[var(--sd-muted)]">
                  {item.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>

        {/* How Monitoring Works */}
        <section
          aria-labelledby="how-monitoring-heading"
          className="mt-14 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-sage)] p-6 sm:p-8"
        >
          <div className="flex items-center gap-2 text-[var(--sd-teal)]">
            <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold">Scheduled monitoring</span>
          </div>
          <h2
            id="how-monitoring-heading"
            className="mt-2 font-serif text-2xl text-[var(--sd-ink)]"
          >
            Up to four scheduled checks per day
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-6 text-sm leading-relaxed text-[var(--sd-ink)] sm:grid-cols-2">
            <p>
              Active confirmed reservations are scheduled for up to four monitoring cycles
              every 24 hours in Asia/Kolkata windows, subject to authorised provider
              quotas and source availability.
            </p>
            <p>
              Every check separates provider attempts from valid observations. Only fresh,
              available Exact Match offers with complete totals can create a verified
              savings alert, and unknown cancellation costs stay clearly marked unknown.
            </p>
          </div>
        </section>

        {/* What StayDrop Never Does */}
        <section
          aria-labelledby="never-does-heading"
          className="mt-12 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-6 sm:p-8"
        >
          <div className="flex items-center gap-2 text-[var(--sd-ink)]">
            <Ban className="h-4 w-4 shrink-0 text-[var(--sd-terracotta-ink)]" aria-hidden="true" />
            <h2 id="never-does-heading" className="font-serif text-2xl text-[var(--sd-ink)]">
              What StayDrop never does
            </h2>
          </div>

          <ul className="mt-5 space-y-3 text-sm text-[var(--sd-ink)]">
            {NEVER_DOES.map((rule) => (
              <li key={rule} className="flex items-start gap-2.5">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sd-teal)]"
                  aria-hidden="true"
                />
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </section>
      </section>
    </div>
  );
}
