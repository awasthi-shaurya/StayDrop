import type { ApiErrorEnvelope, ApiErrorPayload } from "@staydrop/contracts/api-errors.schema";

export class StayDropApiError extends Error {
  public readonly code: string;
  public readonly retryable: boolean;
  public readonly correlation_id: string;
  public readonly status: number;

  constructor(payload: ApiErrorPayload, status: number) {
    super(payload.message);
    this.name = "StayDropApiError";
    this.code = payload.code;
    this.retryable = payload.retryable;
    this.correlation_id = payload.correlation_id;
    this.status = status;
  }

  get isUnavailableStatus(): boolean {
    return (
      this.status === 404 ||
      this.status === 501 ||
      this.status === 503 ||
      this.status === 0 ||
      this.code === "NOT_IMPLEMENTED" ||
      this.code === "SERVICE_UNAVAILABLE" ||
      this.code === "NETWORK_UNAVAILABLE"
    );
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isApiErrorEnvelope(value: unknown): value is ApiErrorEnvelope {
  if (!isRecord(value) || !isRecord(value.error)) {
    return false;
  }
  const err = value.error;
  return (
    typeof err.code === "string" &&
    typeof err.message === "string" &&
    typeof err.retryable === "boolean" &&
    typeof err.correlation_id === "string"
  );
}

export function parseErrorEnvelope(
  payload: unknown,
  status: number,
  fallbackCorrelationId = "unknown",
): StayDropApiError {
  if (isApiErrorEnvelope(payload)) {
    return new StayDropApiError(payload.error, status);
  }

  const fallbackCode =
    status === 404
      ? "NOT_FOUND"
      : status === 501
        ? "NOT_IMPLEMENTED"
        : status === 503
          ? "SERVICE_UNAVAILABLE"
          : status >= 500
            ? "INTERNAL_ERROR"
            : "REQUEST_FAILED";

  return new StayDropApiError(
    {
      code: fallbackCode,
      message:
        status === 501 || status === 404
          ? "Endpoint is currently unavailable."
          : "Request could not be completed.",
      retryable: status >= 500 || status === 429 || status === 0,
      correlation_id: fallbackCorrelationId,
    },
    status,
  );
}

export function toApiError(error: unknown): StayDropApiError {
  if (error instanceof StayDropApiError) {
    return error;
  }
  if (error instanceof DOMException && error.name === "AbortError") {
    return new StayDropApiError(
      {
        code: "REQUEST_ABORTED",
        message: "Request was cancelled.",
        retryable: true,
        correlation_id: "aborted",
      },
      0,
    );
  }
  return new StayDropApiError(
    {
      code: "NETWORK_UNAVAILABLE",
      message: "Service is currently unreachable.",
      retryable: true,
      correlation_id: "network",
    },
    0,
  );
}
