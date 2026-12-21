"use client";

import { useState } from "react";
import { Building2, MapPin, ShieldCheck } from "lucide-react";
import type { HotelDetailHeader as HotelDetailHeaderData } from "@staydrop/contracts/comparison.schema";
import type {
  SearchCriteria,
  SearchDraftInput,
} from "@staydrop/contracts/search-request.schema";
import { Breadcrumbs } from "@/components/app-navigation";
import { SearchCriteriaSummary } from "@/features/search/results-toolbar";
import { SearchForm } from "@/features/search/search-form";

export function PropertyIdentityNotice({
  note,
}: {
  note?: string | null;
}) {
  return (
    <div className="flex items-start gap-2 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] px-3.5 py-2.5 text-xs text-[var(--sd-muted)]">
      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sd-teal)]" aria-hidden="true" />
      <span>
        {note ??
          "Offers are grouped under one canonical property using verified provider property IDs, address, and location evidence."}
      </span>
    </div>
  );
}

export function HotelDetailHeader({
  hotel,
  searchId,
  criteria,
  criteriaQueryString,
  draftFromUrl,
}: {
  hotel: HotelDetailHeaderData;
  searchId: string;
  criteria: SearchCriteria;
  criteriaQueryString: string;
  draftFromUrl: SearchDraftInput;
}) {
  const [editing, setEditing] = useState(false);
  const resultsHref = `/searches/${encodeURIComponent(searchId)}${
    criteriaQueryString ? `?${criteriaQueryString}` : ""
  }`;

  return (
    <header className="space-y-4">
      <Breadcrumbs
        items={[
          { label: "Search", href: "/searches" },
          { label: "Results", href: resultsHref },
          { label: hotel.name },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-start">
        <div className="space-y-3">
          <h1 className="font-serif text-3xl text-[var(--sd-ink)] sm:text-4xl">
            {hotel.name}
          </h1>
          <p className="flex items-center gap-1.5 text-sm text-[var(--sd-muted)]">
            <MapPin className="h-4 w-4 shrink-0 text-[var(--sd-teal)]" aria-hidden="true" />
            <span>
              {hotel.address}, {hotel.city}, {hotel.state}
            </span>
          </p>
          {hotel.room_summary && (
            <p className="text-sm text-[var(--sd-ink)]">{hotel.room_summary}</p>
          )}
          <PropertyIdentityNotice note={hotel.identity_evidence_note} />
        </div>

        {/* Permitted images only; clean placeholder if none returned */}
        {hotel.images && hotel.images.length > 0 ? (
          <div className="grid grid-cols-2 gap-2 overflow-hidden rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-2">
            {hotel.images.slice(0, 4).map((img) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={img.url}
                src={img.url}
                alt={img.alt}
                className="h-32 w-full rounded-[var(--sd-radius-sm)] object-cover"
              />
            ))}
          </div>
        ) : (
          <div
            role="img"
            aria-label={`${hotel.name} in ${hotel.city}`}
            className="flex min-h-36 flex-col items-center justify-center gap-2 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-sage)] p-6 text-center"
          >
            <Building2 className="h-7 w-7 text-[var(--sd-teal)]" aria-hidden="true" />
            <p className="text-xs font-medium text-[var(--sd-ink)]">
              {hotel.city}, {hotel.state}
            </p>
          </div>
        )}
      </div>

      <SearchCriteriaSummary
        criteria={criteria}
        onEdit={() => setEditing((prev) => !prev)}
      />

      {editing && (
        <SearchForm variant="full" initialDraft={draftFromUrl} />
      )}
    </header>
  );
}
