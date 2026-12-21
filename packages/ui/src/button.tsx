"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { forwardRef } from "react";
import { type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { motion, useReducedMotion, type Transition } from "motion/react";
import {
  buttonVariants,
  cn,
  getMotionTransition,
  type MotionDurationKey,
  type MotionEasingKey,
} from "./typography";

export { buttonVariants, cn };

export function useReducedMotionTransition(
  duration: MotionDurationKey = "fast",
  easing: MotionEasingKey = "enter",
): { prefersReducedMotion: boolean; transition: Transition } {
  const prefersReducedMotion = Boolean(useReducedMotion());
  return {
    prefersReducedMotion,
    transition: getMotionTransition(duration, easing, prefersReducedMotion),
  };
}

export interface ButtonProps
  extends Omit<
      ButtonHTMLAttributes<HTMLButtonElement>,
      "onAnimationStart" | "onDrag" | "onDragStart" | "onDragEnd"
    >,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
  children?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size, loading = false, disabled, children, type = "button", ...props },
    ref,
  ) => {
    const { prefersReducedMotion, transition } = useReducedMotionTransition("micro", "enter");
    const isDisabled = Boolean(disabled || loading);

    return (
      <motion.button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        whileTap={isDisabled || prefersReducedMotion ? undefined : { scale: 0.985 }}
        transition={transition}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      >
        {loading && (
          <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
        )}
        <span>{children}</span>
      </motion.button>
    );
  },
);

Button.displayName = "Button";
