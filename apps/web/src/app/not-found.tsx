import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl px-6 py-16">
      <h1 className="text-xl font-semibold">Page not found</h1>
      <p className="mt-2 text-sm text-[var(--sd-muted)]">
        The requested StayDrop page could not be found.
      </p>
      <Link
        href="/"
        className="mt-4 inline-block text-sm font-medium text-[var(--sd-teal)] underline"
      >
        Return to home
      </Link>
    </section>
  );
}
