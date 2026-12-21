"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  Dialog as RadixDialog,
  Toast as RadixToast,
  Tooltip as RadixTooltip,
} from "radix-ui";
import { cn, useReducedMotionTransition } from "./button";

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  trigger,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  trigger?: ReactNode;
  children: ReactNode;
}) {
  const { prefersReducedMotion, transition } = useReducedMotionTransition("normal", "enter");

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>}
      <AnimatePresence>
        {open && (
          <RadixDialog.Portal forceMount>
            <RadixDialog.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={transition}
                className="fixed inset-0 z-50 bg-[var(--sd-ink)]/35"
              />
            </RadixDialog.Overlay>
            <RadixDialog.Content asChild forceMount>
              <motion.div
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                transition={transition}
                className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-6 shadow-[var(--sd-shadow-sm)] focus:outline-none"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <RadixDialog.Title className="font-serif text-xl text-[var(--sd-ink)]">
                      {title}
                    </RadixDialog.Title>
                    {description && (
                      <RadixDialog.Description className="mt-1 text-sm text-[var(--sd-muted)]">
                        {description}
                      </RadixDialog.Description>
                    )}
                  </div>
                  <RadixDialog.Close
                    aria-label="Close dialog"
                    className="inline-flex min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 items-center justify-center rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] text-[var(--sd-ink)] hover:bg-[var(--sd-paper-subtle)]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </RadixDialog.Close>
                </div>
                <div className="mt-4">{children}</div>
              </motion.div>
            </RadixDialog.Content>
          </RadixDialog.Portal>
        )}
      </AnimatePresence>
    </RadixDialog.Root>
  );
}

export function Drawer({
  open,
  onOpenChange,
  title,
  side = "right",
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  side?: "left" | "right" | "bottom";
  children: ReactNode;
}) {
  const { prefersReducedMotion, transition } = useReducedMotionTransition("normal", "enter");

  const positionClass =
    side === "bottom"
      ? "inset-x-0 bottom-0 max-h-[85vh] rounded-t-[var(--sd-radius-xl)] border-t"
      : side === "left"
        ? "inset-y-0 left-0 w-[min(86vw,22rem)] border-r"
        : "inset-y-0 right-0 w-[min(86vw,22rem)] border-l";

  const initialTransform = prefersReducedMotion
    ? { opacity: 0 }
    : side === "bottom"
      ? { opacity: 0, y: "100%" }
      : side === "left"
        ? { opacity: 0, x: "-100%" }
        : { opacity: 0, x: "100%" };

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <RadixDialog.Portal forceMount>
            <RadixDialog.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={transition}
                className="fixed inset-0 z-50 bg-[var(--sd-ink)]/35"
              />
            </RadixDialog.Overlay>
            <RadixDialog.Content asChild forceMount>
              <motion.div
                initial={initialTransform}
                animate={{ opacity: 1, x: 0, y: 0 }}
                exit={initialTransform}
                transition={transition}
                className={cn(
                  "fixed z-50 flex flex-col border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-[var(--sd-shadow-sm)] focus:outline-none",
                  positionClass,
                )}
              >
                <div className="flex items-center justify-between gap-3 border-b border-[var(--sd-border)] pb-3">
                  <RadixDialog.Title className="font-serif text-lg text-[var(--sd-ink)]">
                    {title}
                  </RadixDialog.Title>
                  <RadixDialog.Close
                    aria-label="Close navigation drawer"
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] text-[var(--sd-ink)] hover:bg-[var(--sd-paper-subtle)]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </RadixDialog.Close>
                </div>
                <div className="mt-4 flex-1 overflow-y-auto">{children}</div>
              </motion.div>
            </RadixDialog.Content>
          </RadixDialog.Portal>
        )}
      </AnimatePresence>
    </RadixDialog.Root>
  );
}

export function Tooltip({
  content,
  children,
}: {
  content: string;
  children: ReactNode;
}) {
  return (
    <RadixTooltip.Provider delayDuration={200}>
      <RadixTooltip.Root>
        <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
        <RadixTooltip.Portal>
          <RadixTooltip.Content
            sideOffset={6}
            className="z-50 max-w-xs rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-ink)] px-3 py-1.5 text-xs text-[var(--sd-surface)] shadow-[var(--sd-shadow-xs)]"
          >
            {content}
            <RadixTooltip.Arrow className="fill-[var(--sd-ink)]" />
          </RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <RadixToast.Provider swipeDirection="right">
      {children}
      <RadixToast.Viewport className="fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2 outline-none" />
    </RadixToast.Provider>
  );
}

export function Toast({
  open,
  onOpenChange,
  title,
  description,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
}) {
  return (
    <RadixToast.Root
      open={open}
      onOpenChange={onOpenChange}
      className="flex items-start justify-between gap-3 rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-surface)] p-4 shadow-[var(--sd-shadow-sm)]"
    >
      <div>
        <RadixToast.Title className="text-sm font-semibold text-[var(--sd-ink)]">
          {title}
        </RadixToast.Title>
        {description && (
          <RadixToast.Description className="mt-1 text-xs text-[var(--sd-muted)]">
            {description}
          </RadixToast.Description>
        )}
      </div>
      <RadixToast.Close
        aria-label="Dismiss notification"
        className="inline-flex min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 items-center justify-center rounded-[var(--sd-radius-sm)] text-[var(--sd-muted)] hover:bg-[var(--sd-paper-subtle)] hover:text-[var(--sd-ink)]"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </RadixToast.Close>
    </RadixToast.Root>
  );
}
