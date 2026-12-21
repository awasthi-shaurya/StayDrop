import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/loading-state";
import { SignUpForm } from "@/features/account/sign-up-form";

export const metadata: Metadata = {
  title: "Create account",
  description: "Register for the StayDrop free initial pilot (up to 100 users).",
};

export default function SignUpPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading registration form..." rows={4} />}>
      <SignUpForm />
    </Suspense>
  );
}
