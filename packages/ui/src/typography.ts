import { cva } from "class-variance-authority";
import { clsx, type ClassValue } from "clsx";
import type { Transition } from "motion/react";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export const buttonVariants = cva(
  "inline-flex min-h-11 sm:min-h-10 items-center justify-center gap-2 rounded-[var(--sd-radius-md)] border text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)] disabled:pointer-events-none disabled:opacity-55 select-none",
  {
    variants: {
      variant: {
        primary:
          "border-transparent bg-[var(--sd-teal)] text-[var(--sd-surface)] hover:bg-[var(--sd-teal-hover)] shadow-[var(--sd-shadow-xs)]",
        secondary:
          "border-[var(--sd-border)] bg-[var(--sd-sage)] text-[var(--sd-ink)] hover:bg-[var(--sd-paper-subtle)]",
        outline:
          "border-[var(--sd-border)] bg-[var(--sd-surface)] text-[var(--sd-ink)] hover:bg-[var(--sd-paper-subtle)]",
        ghost:
          "border-transparent bg-transparent text-[var(--sd-ink)] hover:bg-[var(--sd-paper-subtle)]",
        accent:
          "border-transparent bg-[var(--sd-terracotta)] text-[var(--sd-ink)] hover:opacity-90 shadow-[var(--sd-shadow-xs)]",
        destructive:
          "border-[var(--sd-error-border)] bg-[var(--sd-error-fg)] text-[var(--sd-surface)] hover:opacity-95",
      },
      size: {
        sm: "min-h-11 sm:min-h-9 px-3 text-xs",
        md: "min-h-11 sm:min-h-10 px-4 py-2 text-sm",
        lg: "min-h-12 px-5 py-2.5 text-base",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export const TYPE_SCALE = {
  display: "font-serif text-3xl sm:text-4xl font-normal tracking-tight text-[var(--sd-ink)]",
  heading: "font-serif text-xl sm:text-2xl font-normal tracking-tight text-[var(--sd-ink)]",
  subheading: "font-sans text-base sm:text-lg font-semibold text-[var(--sd-ink)]",
  body: "font-sans text-sm sm:text-base leading-relaxed text-[var(--sd-ink)]",
  label: "font-sans text-sm font-medium text-[var(--sd-ink)]",
  metadata: "font-sans text-xs text-[var(--sd-muted)]",
  numeric: "font-mono tabular-nums text-[var(--sd-ink)]",
} as const;

export const MOTION_DURATIONS = {
  micro: 0.12, // 100-140ms
  fast: 0.165, // 150-180ms
  normal: 0.22, // 180-250ms
  medium: 0.36, // 300-450ms
  slow: 0.62, // 500-750ms
} as const;

export type MotionDurationKey = keyof typeof MOTION_DURATIONS;

export const MOTION_EASINGS = {
  enter: [0.16, 1, 0.3, 1] as const, // ease-out entering
  layout: [0.4, 0, 0.2, 1] as const, // ease-in-out layout
  progress: "linear" as const,
};

export type MotionEasingKey = keyof typeof MOTION_EASINGS;

export const MOTION_DELAYS = {
  heroSupporting: 0.08,
  heroSearch: 0.12,
  staggerStep: 0.035,
  maxStagger: 0.21,
} as const;

export const MOTION_VARIANTS = {
  fade: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
  },
  fadeUp: {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
  },
  slideInRight: {
    initial: { opacity: 0, x: 8 },
    animate: { opacity: 1, x: 0 },
  },
} as const;

export const STATUS_PULSE_TRANSITION: Transition = {
  duration: MOTION_DURATIONS.slow,
  repeat: Infinity,
  repeatDelay: 0.65,
  ease: MOTION_EASINGS.enter,
};

export function getMotionTransition(
  duration: MotionDurationKey,
  easing: MotionEasingKey = "enter",
  prefersReducedMotion: boolean | null = false,
  delaySeconds = 0,
): Transition {
  if (prefersReducedMotion) {
    return { duration: 0.001, delay: 0 };
  }
  return {
    duration: MOTION_DURATIONS[duration],
    ease: MOTION_EASINGS[easing],
    ...(delaySeconds > 0 ? { delay: delaySeconds } : {}),
  };
}
