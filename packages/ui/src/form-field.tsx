"use client";

import type { InputHTMLAttributes, ReactNode } from "react";
import { forwardRef, useId } from "react";
import { Check, ChevronDown } from "lucide-react";
import { motion } from "motion/react";
import {
  Checkbox as RadixCheckbox,
  RadioGroup as RadixRadioGroup,
  Select as RadixSelect,
  Switch as RadixSwitch,
} from "radix-ui";
import { cn, useReducedMotionTransition } from "./button";

export function FormField({
  id,
  label,
  hint,
  error,
  success,
  required,
  children,
  className,
}: {
  id?: string;
  label: string;
  hint?: string;
  error?: string;
  success?: string;
  required?: boolean;
  children: (controlProps: {
    id: string;
    describedBy?: string;
    invalid?: boolean;
  }) => ReactNode;
  className?: string;
}) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const feedbackId = error
    ? `${fieldId}-error`
    : success
      ? `${fieldId}-success`
      : undefined;
  const describedBy = [hintId, feedbackId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={fieldId} className="text-sm font-medium text-[var(--sd-ink)]">
        {label}
        {required && (
          <span className="ml-1 text-[var(--sd-error-fg)]" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {hint && (
        <p id={hintId} className="text-xs text-[var(--sd-muted)]">
          {hint}
        </p>
      )}
      {children({ id: fieldId, describedBy, invalid: Boolean(error) })}
      {error && (
        <p id={feedbackId} role="alert" className="text-xs font-medium text-[var(--sd-error-fg)]">
          {error}
        </p>
      )}
      {!error && success && (
        <p id={feedbackId} className="text-xs font-medium text-[var(--sd-success-fg)]">
          {success}
        </p>
      )}
    </div>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  state?: "default" | "error" | "success";
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, state = "default", ...props }, ref) => {
    const stateClasses =
      state === "error"
        ? "border-[var(--sd-error-fg)] focus-visible:outline-[var(--sd-error-fg)]"
        : state === "success"
          ? "border-[var(--sd-success-fg)] focus-visible:outline-[var(--sd-success-fg)]"
          : "border-[var(--sd-border)] hover:border-[var(--sd-muted)] focus-visible:outline-[var(--sd-focus-ring)]";

    return (
      <input
        ref={ref}
        aria-invalid={state === "error" || undefined}
        className={cn(
          "min-h-11 sm:min-h-10 w-full rounded-[var(--sd-radius-md)] border bg-[var(--sd-surface)] px-3 py-2 text-sm text-[var(--sd-ink)] placeholder:text-[var(--sd-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:bg-[var(--sd-paper-subtle)] disabled:opacity-60",
          stateClasses,
          className,
        )}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export function Select({
  id,
  value,
  onValueChange,
  options,
  placeholder = "Select an option",
  disabled = false,
  state = "default",
  ariaDescribedBy,
  className,
}: {
  id?: string;
  value?: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  state?: "default" | "error" | "success";
  ariaDescribedBy?: string;
  className?: string;
}) {
  const borderClass =
    state === "error"
      ? "border-[var(--sd-error-fg)]"
      : state === "success"
        ? "border-[var(--sd-success-fg)]"
        : "border-[var(--sd-border)] hover:border-[var(--sd-muted)]";

  return (
    <RadixSelect.Root value={value} onValueChange={onValueChange} disabled={disabled}>
      <RadixSelect.Trigger
        id={id}
        aria-describedby={ariaDescribedBy}
        aria-invalid={state === "error" || undefined}
        className={cn(
          "inline-flex min-h-11 sm:min-h-10 w-full items-center justify-between gap-2 rounded-[var(--sd-radius-md)] border bg-[var(--sd-surface)] px-3 py-2 text-sm text-[var(--sd-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)] disabled:cursor-not-allowed disabled:opacity-60",
          borderClass,
          className,
        )}
      >
        <RadixSelect.Value placeholder={placeholder} />
        <RadixSelect.Icon>
          <ChevronDown className="h-4 w-4 text-[var(--sd-muted)]" aria-hidden="true" />
        </RadixSelect.Icon>
      </RadixSelect.Trigger>
      <RadixSelect.Portal>
        <RadixSelect.Content
          position="popper"
          sideOffset={4}
          className="z-50 max-h-64 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-[var(--sd-radius-md)] border border-[var(--sd-border)] bg-[var(--sd-surface)] shadow-[var(--sd-shadow-sm)]"
        >
          <RadixSelect.Viewport className="p-1">
            {options.map((opt) => (
              <RadixSelect.Item
                key={opt.value}
                value={opt.value}
                disabled={opt.disabled}
                className="relative flex min-h-11 sm:min-h-9 cursor-pointer select-none items-center rounded-[var(--sd-radius-sm)] py-1.5 pr-3 pl-8 text-sm text-[var(--sd-ink)] outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-[var(--sd-sage)]"
              >
                <span className="absolute left-2 inline-flex h-4 w-4 items-center justify-center">
                  <RadixSelect.ItemIndicator>
                    <Check className="h-3.5 w-3.5 text-[var(--sd-teal)]" aria-hidden="true" />
                  </RadixSelect.ItemIndicator>
                </span>
                <RadixSelect.ItemText>{opt.label}</RadixSelect.ItemText>
              </RadixSelect.Item>
            ))}
          </RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  );
}

export function Checkbox({
  id,
  checked,
  onCheckedChange,
  label,
  disabled = false,
  className,
}: {
  id?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  className?: string;
}) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const { prefersReducedMotion, transition } = useReducedMotionTransition("micro", "enter");

  return (
    <div className={cn("inline-flex min-h-11 items-center gap-2.5", className)}>
      <RadixCheckbox.Root
        id={controlId}
        checked={checked}
        onCheckedChange={(v) => onCheckedChange(v === true)}
        disabled={disabled}
        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[var(--sd-radius-sm)] border border-[var(--sd-border)] bg-[var(--sd-surface)] data-[state=checked]:border-[var(--sd-teal)] data-[state=checked]:bg-[var(--sd-teal)] data-[state=checked]:text-[var(--sd-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)] disabled:cursor-not-allowed disabled:opacity-55"
      >
        <RadixCheckbox.Indicator asChild>
          <motion.span
            initial={prefersReducedMotion ? false : { scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={transition}
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          </motion.span>
        </RadixCheckbox.Indicator>
      </RadixCheckbox.Root>
      <label
        htmlFor={controlId}
        className="cursor-pointer text-sm text-[var(--sd-ink)] select-none"
      >
        {label}
      </label>
    </div>
  );
}

export function RadioGroup({
  value,
  onValueChange,
  options,
  ariaLabel,
  disabled = false,
  className,
}: {
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  ariaLabel: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <RadixRadioGroup.Root
      value={value}
      onValueChange={onValueChange}
      aria-label={ariaLabel}
      disabled={disabled}
      className={cn("flex flex-col gap-1.5", className)}
    >
      {options.map((opt) => (
        <label
          key={opt.value}
          className="inline-flex min-h-11 sm:min-h-9 cursor-pointer items-center gap-2.5 text-sm text-[var(--sd-ink)]"
        >
          <RadixRadioGroup.Item
            value={opt.value}
            disabled={opt.disabled}
            className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--sd-border)] bg-[var(--sd-surface)] data-[state=checked]:border-[var(--sd-teal)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)] disabled:opacity-55"
          >
            <RadixRadioGroup.Indicator className="h-2.5 w-2.5 rounded-full bg-[var(--sd-teal)]" />
          </RadixRadioGroup.Item>
          <span>{opt.label}</span>
        </label>
      ))}
    </RadixRadioGroup.Root>
  );
}

export function Toggle({
  id,
  checked,
  onCheckedChange,
  label,
  disabled = false,
  className,
}: {
  id?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  className?: string;
}) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const { prefersReducedMotion, transition } = useReducedMotionTransition("fast", "layout");

  return (
    <div className={cn("inline-flex min-h-11 items-center gap-3", className)}>
      <RadixSwitch.Root
        id={controlId}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-[var(--sd-border)] bg-[var(--sd-paper-subtle)] p-0.5 transition-colors data-[state=checked]:border-[var(--sd-teal)] data-[state=checked]:bg-[var(--sd-teal)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)] disabled:cursor-not-allowed disabled:opacity-55"
      >
        <RadixSwitch.Thumb asChild>
          <motion.span
            layout={!prefersReducedMotion}
            transition={transition}
            className="block h-4.5 w-4.5 rounded-full bg-[var(--sd-surface)] shadow-[var(--sd-shadow-xs)]"
            style={{
              x: checked ? 20 : 0,
            }}
          />
        </RadixSwitch.Thumb>
      </RadixSwitch.Root>
      <label
        htmlFor={controlId}
        className="cursor-pointer text-sm text-[var(--sd-ink)] select-none"
      >
        {label}
      </label>
    </div>
  );
}
