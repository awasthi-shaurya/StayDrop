import type { Metadata } from "next";
import Link from "next/link";
import { RetentionPolicyOverview } from "@/features/privacy/data-export-request";
import { buttonVariants } from "@staydrop/ui/typography";

export const metadata: Metadata = {
  title: "Privacy — StayDrop",
  description:
    "How StayDrop handles hotel confirmation PDFs, India rate comparisons, WhatsApp consent, and account deletion.",
};

export default function PublicPrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <header className="space-y-3 border-b border-[var(--sd-border)] pb-6">
        <h1 className="font-serif text-4xl font-normal tracking-tight text-[var(--sd-ink)]">
          Privacy &amp; data handling
        </h1>
        <p className="max-w-2xl text-base text-[var(--sd-muted)]">
          StayDrop operates solely on authorised India hotel feeds and reservations you
          explicitly submit. We never ask for OTA account passwords, session cookies, or
          payment card details.
        </p>
      </header>

      <RetentionPolicyOverview />

      <section className="space-y-3 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5">
        <h2 className="font-serif text-xl font-normal text-[var(--sd-ink)]">
          Your controls
        </h2>
        <p className="text-sm text-[var(--sd-muted)]">
          WhatsApp alerts require a separate recorded opt-in and can be stopped at any
          time. Signed-in users can request data export or permanent account deletion from
          Settings.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link href="/privacy/export" className={buttonVariants({ variant: "outline" })}>
            Export your data
          </Link>
          <Link href="/privacy/delete" className={buttonVariants({ variant: "outline" })}>
            Account deletion
          </Link>
          <Link href="/support" className={buttonVariants({ variant: "ghost" })}>
            Contact support
          </Link>
        </div>
      </section>
    </div>
  );
}
