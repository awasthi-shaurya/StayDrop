export type ProviderRunOutcome =
  | "Success"
  | "Partial"
  | "NoInventory"
  | "Unavailable"
  | "RateLimited"
  | "Failed"
  | "Unsupported";

export type CoverageStatus =
  | "checked"
  | "unavailable"
  | "unsupported"
  | "no_inventory"
  | "rate_limited"
  | "inconclusive";

export interface ProviderRun {
  id: string;
  provider: string;
  outcome: ProviderRunOutcome;
  coverage_status: CoverageStatus;
  started_at: string;
  finished_at: string | null;
  error_code: string | null;
  message: string | null;
}
