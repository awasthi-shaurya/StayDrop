"use client";

import Link from "next/link";
import { ArrowRight, Building2, CheckCircle2, Clock, MapPin } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { HotelResult } from "@staydrop/contracts/search-result.schema";
import { formatRelativeTime } from "@staydrop/i18n/date-format";
import { buttonVariants, cn } from "@staydrop/ui/button";
import { Price } from "@staydrop/ui/price-display";
import { Badge } from "@staydrop/ui/status-badge";
import { getMotionTransition, MOTION_DELAYS } from "@staydrop/ui/typography";

export function HotelResultCard({
  hotel,
  searchId,
  criteriaQueryString,
  index = 0,
  animateInitialEntrance = false,
  className,
}: {
  hotel: HotelResult;
  searchId: string;
  criteriaQueryString?: string;
  index?: number;
  animateInitialEntrance?: boolean;
  className?: string;
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const fastTransition = getMotionTransition("fast", "enter", prefersReducedMotion);

  const detailPath = `/searches/${encodeURIComponent(searchId)}/hotels/${encodeURIComponent(
    hotel.canonical_hotel_id,
  )}${criteriaQueryString ? `?${criteriaQueryString}` : ""}`;

  const totalComplete = hotel.best_total_complete !== false && hotel.best_total !== null;

  return (
    <motion.article
      layout={!prefersReducedMotion}
      initial={
        animateInitialEntrance && !prefersReducedMotion
          ? { opacity: 0, y: 8 }
          : false
      }
      animate={{ opacity: 1, y: 0 }}
      transition={getMotionTransition(
        "normal",
        "layout",
        prefersReducedMotion,
        animateInitialEntrance
          ? Math.min(index * MOTION_DELAYS.staggerStep, MOTION_DELAYS.maxStagger)
          : 0,
      )}
      className={cn(
        "group overflow-hidden rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] shadow-[var(--sd-shadow-xs)] transition-shadow hover:shadow-[var(--sd-shadow-sm)]",
        className,
      )}
    >
      <div className="grid grid-cols-1 md:grid-cols-[13rem_1fr_auto]">
        {/* Left: Authentic property photo if returned by API, else clean architectural frame */}
        <div className="overflow-hidden border-b border-[var(--sd-border)] bg-[var(--sd-sage)] md:border-r md:border-b-0">
          <motion.div
            whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
            transition={fastTransition}
            className="flex h-44 w-full items-center justify-center md:h-full md:min-h-44"
          >
            {hotel.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={hotel.image_url}
                alt={hotel.image_alt ?? `${hotel.name} in ${hotel.city}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                role="img"
                aria-label={hotel.image_alt ?? `${hotel.name} property placeholder`}
                className="flex flex-col items-center justify-center gap-2 p-4 text-center"
              >
                <Building2 className="h-7 w-7 text-[var(--sd-teal)]" aria-hidden="true" />
                <span className="text-xs font-medium text-[var(--sd-ink)]">
                  {hotel.city}, {hotel.state}
                </span>
              </div>
            )}
          </motion.div>
        </div>

        {/* Middle: Canonical identity & available source attributes */}
        <div className="flex flex-col justify-between gap-3 p-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {hotel.best_total_basis_label && (
                <Badge tone="teal">{hotel.best_total_basis_label}</Badge>
              )}
              {hotel.has_equivalent_offers && (
                <Badge
                  tone="verified"
                  icon={<CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                >
                  Equivalent offers available
                </Badge>
              )}
            </div>

            <h3 className="font-serif text-xl text-[var(--sd-ink)]">{hotel.name}</h3>

            <p className="flex items-center gap-1.5 text-xs text-[var(--sd-muted)]">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {hotel.address}, {hotel.city}, {hotel.state}
              </span>
            </p>

            {hotel.property_highlights && hotel.property_highlights.length > 0 && (
              <ul className="flex flex-wrap gap-2 pt-1">
                {hotel.property_highlights.map((item) => (
                  <li
                    key={item}
                    className="rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-paper)] px-2 py-0.5 text-xs text-[var(--sd-ink)]"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[var(--sd-border)] pt-3 text-xs text-[var(--sd-muted)]">
            <span>
              {hotel.offer_count} {hotel.offer_count === 1 ? "source offer" : "source offers"}
            </span>
            {hotel.last_observed_at && (
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Checked {formatRelativeTime(hotel.last_observed_at)}</span>
              </span>
            )}
          </div>
        </div>

        {/* Right: Indicative total & Compare offers CTA */}
        <div className="flex flex-col justify-between gap-4 border-t border-[var(--sd-border)] bg-[var(--sd-paper)] p-5 md:min-w-52 md:border-t-0 md:border-l md:text-right">
          <div className="space-y-1 md:items-end md:text-right">
            <p className="text-xs font-medium text-[var(--sd-muted)]">
              Indicative full-stay total
            </p>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${hotel.best_total ?? "null"}-${String(totalComplete)}`}
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
                transition={fastTransition}
              >
                <Price
                  total={hotel.best_total}
                  currency={hotel.currency}
                  totalComplete={totalComplete}
                  size="lg"
                  className="md:items-end"
                />
              </motion.div>
            </AnimatePresence>
          </div>

          <Link
            href={detailPath}
            className={cn(buttonVariants({ variant: "primary", size: "md" }), "w-full")}
          >
            <span>Compare offers</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
