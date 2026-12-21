"use client";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="mx-auto max-w-xl px-6 py-16" role="alert">
      <h1 className="text-xl font-semibold">Something went wrong</h1>
      <p className="mt-2 text-sm text-[var(--sd-muted)]">
        {error.message || "An unexpected error occurred while rendering this page."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-4 rounded border border-[var(--sd-border)] bg-[var(--sd-surface)] px-4 py-2 text-sm font-medium text-[var(--sd-ink)]"
      >
        Try again
      </button>
    </section>
  );
}
