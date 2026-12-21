"use client";

import type { ReactNode } from "react";
import { useId } from "react";
import { ChevronDown } from "lucide-react";
import { motion } from "motion/react";
import { Accordion as RadixAccordion, Tabs as RadixTabs } from "radix-ui";
import { cn, useReducedMotionTransition } from "./button";

export interface TableColumn<T> {
  key: string;
  header: string;
  align?: "left" | "right";
  render: (row: T) => ReactNode;
}

export function AccessibleTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  className,
}: {
  caption: string;
  columns: Array<TableColumn<T>>;
  rows: T[];
  rowKey: (row: T, index: number) => string;
  className?: string;
}) {
  return (
    <div
      role="region"
      aria-label={`${caption} table (horizontally scrollable)`}
      tabIndex={0}
      className={cn(
        "w-full overflow-x-auto rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)]",
        className,
      )}
    >
      <table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-[var(--sd-border)] bg-[var(--sd-paper)]">
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={cn(
                  "px-4 py-3 text-xs font-semibold text-[var(--sd-ink)]",
                  col.align === "right" ? "text-right" : "text-left",
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr
              key={rowKey(row, idx)}
              className="border-b border-[var(--sd-border)] last:border-b-0"
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={cn(
                    "px-4 py-3 text-[var(--sd-ink)]",
                    col.align === "right" ? "text-right" : "text-left",
                  )}
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export interface TabItem {
  value: string;
  label: string;
  content: ReactNode;
}

export function Tabs({
  value,
  onValueChange,
  items,
  ariaLabel,
  className,
}: {
  value: string;
  onValueChange: (value: string) => void;
  items: TabItem[];
  ariaLabel: string;
  className?: string;
}) {
  const indicatorGroup = useId();
  const { prefersReducedMotion, transition } = useReducedMotionTransition("fast", "layout");

  return (
    <RadixTabs.Root value={value} onValueChange={onValueChange} className={className}>
      <RadixTabs.List
        aria-label={ariaLabel}
        className="flex flex-wrap gap-1 border-b border-[var(--sd-border)]"
      >
        {items.map((item) => {
          const isActive = item.value === value;
          return (
            <RadixTabs.Trigger
              key={item.value}
              value={item.value}
              className={cn(
                "relative min-h-11 px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sd-focus-ring)]",
                isActive ? "text-[var(--sd-teal)]" : "text-[var(--sd-muted)] hover:text-[var(--sd-ink)]",
              )}
            >
              <span>{item.label}</span>
              {isActive &&
                (prefersReducedMotion ? (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 bottom-0 left-0 h-0.5 bg-[var(--sd-teal)]"
                  />
                ) : (
                  <motion.span
                    layoutId={`tabs-indicator-${indicatorGroup}`}
                    transition={transition}
                    aria-hidden="true"
                    className="absolute right-0 bottom-0 left-0 h-0.5 bg-[var(--sd-teal)]"
                  />
                ))}
            </RadixTabs.Trigger>
          );
        })}
      </RadixTabs.List>
      {items.map((item) => (
        <RadixTabs.Content
          key={item.value}
          value={item.value}
          className="pt-4 focus-visible:outline-2 focus-visible:outline-[var(--sd-focus-ring)]"
        >
          {item.content}
        </RadixTabs.Content>
      ))}
    </RadixTabs.Root>
  );
}

export interface AccordionItemData {
  value: string;
  trigger: string;
  content: ReactNode;
}

export function Accordion({
  items,
  type = "single",
  className,
}: {
  items: AccordionItemData[];
  type?: "single" | "multiple";
  className?: string;
}) {
  return (
    <RadixAccordion.Root
      type={type}
      collapsible={type === "single" ? true : undefined}
      className={cn(
        "divide-y divide-[var(--sd-border)] rounded-[var(--sd-radius-lg)] border border-[var(--sd-border)] bg-[var(--sd-surface)]",
        className,
      )}
    >
      {items.map((item) => (
        <RadixAccordion.Item key={item.value} value={item.value}>
          <RadixAccordion.Header>
            <RadixAccordion.Trigger className="group flex min-h-11 w-full items-center justify-between gap-4 px-4 py-3 text-left text-sm font-medium text-[var(--sd-ink)] hover:bg-[var(--sd-paper)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--sd-focus-ring)]">
              <span>{item.trigger}</span>
              <ChevronDown
                className="h-4 w-4 shrink-0 text-[var(--sd-muted)] transition-transform group-data-[state=open]:rotate-180"
                aria-hidden="true"
              />
            </RadixAccordion.Trigger>
          </RadixAccordion.Header>
          <RadixAccordion.Content className="px-4 pb-4 text-sm text-[var(--sd-muted)]">
            {item.content}
          </RadixAccordion.Content>
        </RadixAccordion.Item>
      ))}
    </RadixAccordion.Root>
  );
}
