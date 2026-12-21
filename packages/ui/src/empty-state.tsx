"use client";

import type { ErrorInfo, ReactNode } from "react";
import { Component } from "react";
import { AlertCircle, Inbox, RefreshCw } from "lucide-react";
import { Button, cn } from "./button";

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-3 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-6 shadow-[var(--sd-shadow-xs)]",
        className,
      )}
    >
      <div className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-paper)] text-[var(--sd-teal)]">
        {icon ?? <Inbox className="h-4 w-4" aria-hidden="true" />}
      </div>
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-[var(--sd-ink)]">{title}</h2>
        <p className="text-sm text-[var(--sd-muted)]">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Unable to load this information",
  message,
  onRetry,
  className,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start gap-3 rounded-[var(--sd-radius-lg)] border border-[var(--sd-error-border)] bg-[var(--sd-error-bg)] p-5 text-[var(--sd-error-fg)]",
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <h2 className="text-sm font-semibold">{title}</h2>
      </div>
      <p className="text-sm">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </Button>
      )}
    </div>
  );
}

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = {
    hasError: false,
    message: "",
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || "Unexpected rendering failure.",
    };
  }

  public override componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Telemetry hook reserved for observability integration.
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: "" });
    this.props.onReset?.();
  };

  public override render() {
    if (this.state.hasError) {
      return (
        <ErrorState
          title={this.props.fallbackTitle ?? "Something went wrong"}
          message={this.state.message}
          onRetry={this.handleReset}
        />
      );
    }
    return this.props.children;
  }
}
