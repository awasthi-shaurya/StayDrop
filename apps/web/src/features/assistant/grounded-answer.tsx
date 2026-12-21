import { ShieldAlert } from "lucide-react";
import type { AssistantMessageResponse } from "@staydrop/contracts/assistant.schema";
import { formatScheduleTimeIST } from "@staydrop/i18n/date-format";
import { Badge } from "@staydrop/ui/status-badge";

export function GroundedAnswer({
  response,
}: {
  response: AssistantMessageResponse;
}) {
  return (
    <article className="space-y-2.5 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] p-3.5 text-sm text-[var(--sd-ink)]">
      <p className="leading-relaxed">{response.answer}</p>

      {response.grounded_sources.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--sd-border)] pt-2 text-xs">
          <span className="font-medium text-[var(--sd-muted)]">Grounded sources:</span>
          {response.grounded_sources.map((src, i) => (
            <Badge key={`${src.record_id}-${i}`} tone="neutral">
              {src.record_type}: {src.record_id} ({formatScheduleTimeIST(src.observed_at)})
            </Badge>
          ))}
        </div>
      ) : null}

      <p className="flex items-center gap-1.5 text-[11px] text-[var(--sd-muted)]">
        <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[var(--sd-teal)]" aria-hidden="true" />
        <span>
          StayDrop assistant cannot invent live hotel prices or create, modify, or cancel
          bookings.
        </span>
      </p>
    </article>
  );
}
