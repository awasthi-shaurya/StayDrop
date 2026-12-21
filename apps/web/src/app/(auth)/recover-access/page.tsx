import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/loading-state";
import { RecoveryForm } from "@/features/account/recovery-form";

export const metadata: Metadata = {
  title: "Recover access",
  description: "Request password recovery or set a new StayDrop password.",
};

export default function RecoverAccessPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading recovery form..." rows={2} />}>
      <RecoveryForm />
    </Suspense>
  );
}
