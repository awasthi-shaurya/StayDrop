import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/loading-state";
import { SignInForm } from "@/features/account/sign-in-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your StayDrop account using email or Google.",
};

export default function SignInPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading sign-in form..." rows={3} />}>
      <SignInForm />
    </Suspense>
  );
}
