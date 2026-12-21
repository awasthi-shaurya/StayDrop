"use client";

import { useCallback, useRef, useState } from "react";
import type { ClickoutRequest, ClickoutResponse } from "@staydrop/contracts/clickout.schema";
import type { CoverageStatus, ProviderRunOutcome } from "@staydrop/contracts/provider-coverage.schema";
import { apiRequest } from "./client";
import { StayDropApiError, toApiError } from "./errors";

const OUTCOME_TO_COVERAGE_MAP: Record<ProviderRunOutcome, CoverageStatus> = {
  Success: "checked",
  Partial: "inconclusive",
  NoInventory: "no_inventory",
  Unavailable: "unavailable",
  RateLimited: "rate_limited",
  Failed: "inconclusive",
  Unsupported: "unsupported",
};

/**
 * Single authoritative mapper from backend ProviderRunOutcome to user-facing coverage state:
 * checked | unavailable | unsupported | no_inventory | rate_limited | inconclusive.
 */
export function mapProviderOutcomeToCoverage(
  outcome: ProviderRunOutcome,
): CoverageStatus {
  return OUTCOME_TO_COVERAGE_MAP[outcome];
}

export function assertSafeHttpsRedirectUrl(rawUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new StayDropApiError(
      {
        code: "INVALID_REDIRECT_TARGET",
        message: "Provider returned an invalid link.",
        retryable: false,
        correlation_id: "client-link-guard",
      },
      422,
    );
  }
  if (parsed.protocol !== "https:") {
    throw new StayDropApiError(
      {
        code: "UNSAFE_REDIRECT_SCHEME",
        message: "Only HTTPS provider links can be opened.",
        retryable: false,
        correlation_id: "client-link-guard",
      },
      422,
    );
  }
  return parsed.toString();
}

export async function createOfferClickout(
  request: ClickoutRequest,
  signal?: AbortSignal,
): Promise<ClickoutResponse> {
  const response = await apiRequest<ClickoutResponse>(
    `/offers/${encodeURIComponent(request.offer_id)}/clickout`,
    {
      method: "POST",
      body: { search_id: request.search_id },
      idempotencyKey: request.idempotency_key,
      signal,
    },
  );
  return {
    ...response,
    redirect_url: assertSafeHttpsRedirectUrl(response.redirect_url),
  };
}

export type ClickoutStatus = "idle" | "pending" | "opened" | "failed";

export interface ClickoutHookState {
  status: ClickoutStatus;
  activeOfferId: string | null;
  lastResponse: ClickoutResponse | null;
  errorMessage: string | null;
}

function createIdempotencyToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `clk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function useOfferClickout(
  clickoutFn: (
    request: ClickoutRequest,
    signal?: AbortSignal,
  ) => Promise<ClickoutResponse> = createOfferClickout,
) {
  const [state, setState] = useState<ClickoutHookState>({
    status: "idle",
    activeOfferId: null,
    lastResponse: null,
    errorMessage: null,
  });
  const lastRequestRef = useRef<ClickoutRequest | null>(null);

  const execute = useCallback(
    async (request: ClickoutRequest) => {
      setState({
        status: "pending",
        activeOfferId: request.offer_id,
        lastResponse: null,
        errorMessage: null,
      });

      try {
        const res = await clickoutFn(request);
        const safeUrl = assertSafeHttpsRedirectUrl(res.redirect_url);
        if (typeof window !== "undefined" && typeof window.open === "function") {
          window.open(safeUrl, "_blank", "noopener,noreferrer");
        }
        const safeRes: ClickoutResponse = { ...res, redirect_url: safeUrl };
        setState({
          status: "opened",
          activeOfferId: request.offer_id,
          lastResponse: safeRes,
          errorMessage: null,
        });
        return safeRes;
      } catch (err) {
        const apiError = toApiError(err);
        setState({
          status: "failed",
          activeOfferId: request.offer_id,
          lastResponse: null,
          errorMessage: apiError.message,
        });
        return null;
      }
    },
    [clickoutFn],
  );

  const triggerClickout = useCallback(
    async (offerId: string, searchId: string) => {
      const request: ClickoutRequest = {
        offer_id: offerId,
        search_id: searchId,
        idempotency_key: createIdempotencyToken(),
      };
      lastRequestRef.current = request;
      return execute(request);
    },
    [execute],
  );

  const retry = useCallback(async () => {
    if (!lastRequestRef.current) return null;
    return execute(lastRequestRef.current);
  }, [execute]);

  return {
    ...state,
    triggerClickout,
    retry,
  };
}
