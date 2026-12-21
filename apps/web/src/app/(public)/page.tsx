import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, FileCheck2, Lock, ShieldCheck } from "lucide-react";
import { buttonVariants, cn } from "@staydrop/ui/typography";
import { Price } from "@staydrop/ui/price-display";
import {
  PostBookingClassBadge,
  PreBookingClassBadge,
  PreviewBadge,
} from "@staydrop/ui/status-badge";
import {
  DestinationPrefillLink,
  HeroMotionSequence,
  SearchForm,
} from "@/features/search/search-form";

export const metadata: Metadata = {
  title: "StayDrop — Hotel prices, compared properly",
  description:
    "Compare hotel offers before booking. Keep checking whether your stay becomes cheaper after booking.",
};

const HOW_IT_WORKS_STEPS = [
  {
    number: "01",
    title: "Discover",
    description:
      "Search a destination or hotel in India with exact dates, room count, and guest ages.",
  },
  {
    number: "02",
    title: "Compare",
    description:
      "Review full-stay totals, taxes, meals, and cancellation deadlines side by side without mixing unlike rates.",
  },
  {
    number: "03",
    title: "Book externally",
    description:
      "Select the provider offer that fits your stay and finish checkout directly on that provider's site.",
  },
  {
    number: "04",
    title: "Add your reservation",
    description:
      "Paste the booking URL or upload a private PDF confirmation, then verify and confirm the terms.",
  },
  {
    number: "05",
    title: "Monitor",
    description:
      "StayDrop checks authorised sources up to four scheduled times a day for matching availability and prices.",
  },
  {
    number: "06",
    title: "Decide yourself",
    description:
      "Inspect any verified savings alert, weigh known cancellation fees, and choose whether to rebook.",
  },
] as const;

const ILLUSTRATIVE_OFFERS = [
  {
    provider: "Provider A",
    room: "Deluxe King · Breakfast included",
    terms: "Free cancellation until 48h prior",
    total: "12400.00",
    totalComplete: true,
    classification: "EQUIVALENT_RATE" as const,
  },
  {
    provider: "Provider B",
    room: "Deluxe King · Breakfast included",
    terms: "Non-refundable · Pay now",
    total: "11564.00",
    totalComplete: true,
    classification: "DIFFERENT_COMPARABLE_RATE" as const,
  },
  {
    provider: "Provider C",
    room: "Deluxe King · Taxes omitted",
    terms: "Mandatory fees unconfirmed",
    total: null,
    totalComplete: false,
    classification: "INSUFFICIENT_DATA" as const,
  },
] as const;

export default function PublicLandingPage() {
  return (
    <div className="bg-[var(--sd-paper)] text-[var(--sd-ink)]">
      {/* 1. Asymmetric Editorial Hero */}
      <section className="mx-auto max-w-6xl px-4 pt-10 pb-14 sm:px-6 lg:pt-16 lg:pb-20">
        <HeroMotionSequence
          headline={
            <div className="space-y-4">
              <p className="text-sm font-medium text-[var(--sd-teal)]">
                India hotel price intelligence
              </p>
              <h1 className="font-serif text-4xl leading-[1.12] font-normal tracking-tight text-[var(--sd-ink)] sm:text-5xl">
                A better stay. A smarter price.
              </h1>
            </div>
          }
          supporting={
            <p className="max-w-xl text-base leading-relaxed text-[var(--sd-muted)] sm:text-lg">
              Compare hotel offers before booking. Keep checking whether your stay becomes
              cheaper after booking.
            </p>
          }
          actions={
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link
                href="/searches"
                className={cn(buttonVariants({ variant: "primary", size: "lg" }))}
              >
                <span>Compare before you book</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/how-it-works"
                className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--sd-ink)] underline underline-offset-4 hover:text-[var(--sd-teal)]"
              >
                How StayDrop works
              </Link>
            </div>
          }
          visual={
            <figure className="overflow-hidden rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]">
              <div
                role="img"
                aria-label="Editorial stay ledger showing hotel check-in dates, refundable rate terms, and total payable verification"
                className="bg-[var(--sd-sage)] p-6 sm:p-8"
              >
                <div className="rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-[var(--sd-shadow-xs)]">
                  <div className="flex items-baseline justify-between gap-4 border-b border-[var(--sd-border)] pb-3">
                    <div>
                      <p className="text-xs text-[var(--sd-muted)]">Hotel prices, compared properly</p>
                      <p className="mt-1 font-serif text-xl text-[var(--sd-ink)]">
                        Same room. Same dates. Clear terms.
                      </p>
                    </div>
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--sd-terracotta)]" aria-hidden="true" />
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-4 text-xs sm:grid-cols-3">
                    <div>
                      <p className="text-[var(--sd-muted)]">Comparison basis</p>
                      <p className="mt-1 font-medium text-[var(--sd-ink)]">Full-stay total</p>
                    </div>
                    <div>
                      <p className="text-[var(--sd-muted)]">Refundability</p>
                      <p className="mt-1 font-medium text-[var(--sd-ink)]">Never mixed silently</p>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <p className="text-[var(--sd-muted)]">After booking</p>
                      <p className="mt-1 font-medium text-[var(--sd-ink)]">Up to 4 checks / day</p>
                    </div>
                  </div>
                </div>
              </div>
              <figcaption className="border-t border-[var(--sd-border)] bg-[var(--sd-surface)] px-5 py-3 text-xs text-[var(--sd-muted)]">
                Built for Indian hotel stays — see what different providers are charging before and after you reserve.
              </figcaption>
            </figure>
          }
          searchSlot={<SearchForm variant="hero-slot" />}
        />

        {/* 2. Illustrative Comparison Preview */}
        <div
          aria-labelledby="illustrative-preview-heading"
          className="mt-12 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-[var(--sd-shadow-xs)] sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--sd-border)] pb-4">
            <div>
              <h2
                id="illustrative-preview-heading"
                className="font-serif text-xl text-[var(--sd-ink)]"
              >
                Illustrative rate comparison — Sample Courtyard Stay, Jaipur
              </h2>
              <p className="mt-1 text-xs text-[var(--sd-muted)]">
                Generic placeholders shown to demonstrate how StayDrop separates refundable,
                non-refundable, and incomplete totals. No provider is implied as connected.
              </p>
            </div>
            <PreviewBadge isPreview />
          </div>

          <div className="mt-4 divide-y divide-[var(--sd-border)]">
            {ILLUSTRATIVE_OFFERS.map((offer) => (
              <div
                key={offer.provider}
                className="flex flex-col gap-3 py-4 first:pt-2 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-semibold text-[var(--sd-ink)]">
                      {offer.provider}
                    </span>
                    <PreBookingClassBadge classification={offer.classification} />
                  </div>
                  <p className="text-sm text-[var(--sd-ink)]">{offer.room}</p>
                  <p className="text-xs text-[var(--sd-muted)]">{offer.terms}</p>
                </div>

                <div className="sm:text-right">
                  <Price
                    total={offer.total}
                    totalComplete={offer.totalComplete}
                    currency="INR"
                    size="md"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Featured Destinations (Varied Editorial Arrangement) */}
      <section
        aria-labelledby="featured-destinations-heading"
        className="border-t border-[var(--sd-border)] bg-[var(--sd-surface)] py-14 lg:py-18"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="featured-destinations-heading"
                className="font-serif text-2xl text-[var(--sd-ink)] sm:text-3xl"
              >
                Start with an Indian destination
              </h2>
              <p className="mt-1.5 max-w-xl text-sm text-[var(--sd-muted)]">
                Select a city or hill station to open Search with upcoming placeholder dates
                that you can adjust before querying authorised sources.
              </p>
            </div>
            <Link
              href="/searches"
              className="text-sm font-medium text-[var(--sd-teal)] underline-offset-4 hover:underline"
            >
              Open custom search
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Lead wide editorial feature */}
            <DestinationPrefillLink
              destination="Jaipur"
              region="Rajasthan"
              editorialNote="Heritage havelis and city hotels where breakfast inclusions and cancellation cut-offs vary sharply across booking channels."
              className="bg-[var(--sd-paper)] lg:col-span-7"
            />

            {/* Stacked side column */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
              <DestinationPrefillLink
                destination="Goa"
                region="Coastal West"
                editorialNote="Resort rates where seasonal taxes and non-refundable advance tiers often diverge from headline nightly quotes."
              />
              <DestinationPrefillLink
                destination="Udaipur"
                region="Lakes & Mewar"
                editorialNote="Lakefront stays worth tracking after booking as flexible-rate inventory fluctuates closer to check-in."
              />
            </div>

            {/* Compact bottom editorial strip */}
            <DestinationPrefillLink
              destination="Bengaluru"
              region="Karnataka"
              editorialNote="Business-district stays suited to quick like-for-like total payable checks."
              className="lg:col-span-6"
            />
            <DestinationPrefillLink
              destination="Coorg"
              region="Kodagu"
              editorialNote="Plantation and estate stays with distinct meal-plan and occupancy pricing rules."
              className="lg:col-span-6"
            />
          </div>
        </div>
      </section>

      {/* 4. How It Works (Editorial Sequence) */}
      <section
        aria-labelledby="how-it-works-heading"
        className="border-t border-[var(--sd-border)] py-14 lg:py-18"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2
              id="how-it-works-heading"
              className="font-serif text-2xl text-[var(--sd-ink)] sm:text-3xl"
            >
              One lifecycle from search to check-in
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--sd-muted)]">
              Compare before you book, or import an existing reservation straight into
              monitoring.
            </p>
          </div>

          <ol className="mt-8 grid grid-cols-1 gap-x-8 gap-y-6 border-t border-[var(--sd-border)] pt-6 sm:grid-cols-2 lg:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <li
                key={step.number}
                className="border-b border-[var(--sd-border)] pb-5 sm:border-b-0 sm:pb-0"
              >
                <span className="font-mono text-xs font-semibold tabular-nums text-[var(--sd-terracotta-ink)]">
                  {step.number}
                </span>
                <h3 className="mt-1.5 text-base font-semibold text-[var(--sd-ink)]">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--sd-muted)]">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 5. Post-Booking Monitoring Explanation */}
      <section
        aria-labelledby="monitoring-explanation-heading"
        className="border-t border-[var(--sd-border)] bg-[var(--sd-sage)] py-14 lg:py-18"
      >
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-start">
          <div className="space-y-3 lg:col-span-5">
            <h2
              id="monitoring-explanation-heading"
              className="font-serif text-2xl text-[var(--sd-ink)] sm:text-3xl"
            >
              Your reservation doesn&apos;t have to be your final price.
            </h2>
            <p className="text-sm leading-relaxed text-[var(--sd-ink)]">
              For active reservations, StayDrop schedules up to four checks every 24 hours in
              India Standard Time, subject to authorised provider availability and quotas.
            </p>
            <div className="pt-2">
              <PostBookingClassBadge classification="EXACT_MATCH" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 border-t border-[var(--sd-border)] pt-6 sm:grid-cols-2 lg:col-span-7 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[var(--sd-ink)]">
                What Exact Match means
              </h3>
              <p className="text-sm leading-relaxed text-[var(--sd-ink)]">
                An offer only qualifies as an Exact Match when property identity, stay dates,
                guest occupancy, room type, meals, payment timing, and refund rules match your
                confirmed booking with a complete total.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[var(--sd-ink)]">
                Gross vs. estimated net savings
              </h3>
              <p className="text-sm leading-relaxed text-[var(--sd-ink)]">
                Gross price difference and estimated net savings are always shown separately. If
                cancellation fees or switching penalties are unknown, net savings stays marked
                unknown rather than zero.
              </p>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <h3 className="text-sm font-semibold text-[var(--sd-ink)]">
                Honest source coverage
              </h3>
              <p className="text-sm leading-relaxed text-[var(--sd-ink)]">
                Monitoring coverage depends on authorised APIs. A timed-out or rate-limited
                source is logged as an inconclusive check — never as a price drop or missing
                inventory.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Trust & Boundaries */}
      <section
        aria-labelledby="trust-section-heading"
        className="border-t border-[var(--sd-border)] bg-[var(--sd-surface)] py-14 lg:py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2
            id="trust-section-heading"
            className="font-serif text-2xl text-[var(--sd-ink)]"
          >
            Designed for clear boundaries
          </h2>

          <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2 border-t border-[var(--sd-border)] pt-4">
              <Lock className="h-4 w-4 text-[var(--sd-teal)]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[var(--sd-ink)]">
                No OTA passwords or cards
              </h3>
              <p className="text-xs leading-relaxed text-[var(--sd-muted)]">
                StayDrop never requests or stores booking-site logins, session cookies, or
                payment card numbers.
              </p>
            </div>

            <div className="space-y-2 border-t border-[var(--sd-border)] pt-4">
              <FileCheck2 className="h-4 w-4 text-[var(--sd-teal)]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[var(--sd-ink)]">
                Private PDF handling
              </h3>
              <p className="text-xs leading-relaxed text-[var(--sd-muted)]">
                Confirmation PDFs are stored privately per user account and require your review
                before monitoring starts.
              </p>
            </div>

            <div className="space-y-2 border-t border-[var(--sd-border)] pt-4">
              <ShieldCheck className="h-4 w-4 text-[var(--sd-teal)]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[var(--sd-ink)]">
                You stay in control
              </h3>
              <p className="text-xs leading-relaxed text-[var(--sd-muted)]">
                StayDrop never creates, amends, or cancels bookings on your behalf. All checkout
                decisions remain yours.
              </p>
            </div>

            <div className="space-y-2 border-t border-[var(--sd-border)] pt-4">
              <Clock className="h-4 w-4 text-[var(--sd-teal)]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[var(--sd-ink)]">
                Point-in-time prices
              </h3>
              <p className="text-xs leading-relaxed text-[var(--sd-muted)]">
                Displayed offers reflect when the authorised source was queried. Provider
                checkout governs final price and rooms.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
