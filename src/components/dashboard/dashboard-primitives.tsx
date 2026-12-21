import type { ReactNode } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";

export function DashboardSection({
  eyebrow,
  title,
  description,
  action,
  children,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("border border-midnight/12 bg-white", className)}>
      <div className="flex flex-col gap-5 border-b border-midnight/10 px-6 py-6 sm:flex-row sm:items-end sm:justify-between sm:px-8">
        <div>
          {eyebrow ? (
            <p className="font-sans text-[9px] font-semibold uppercase tracking-[0.28em] text-stone">
              {eyebrow}
            </p>
          ) : null}
          <h2 className="mt-2 font-display text-3xl text-midnight sm:text-4xl">
            {title}
          </h2>
          {description ? (
            <p className="mt-2 max-w-2xl text-sm leading-7 text-charcoal/60">
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="p-6 sm:p-8">{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  detail,
  href,
}: {
  label: string;
  value: string | number;
  detail: string;
  href?: string;
}) {
  const content = (
    <>
      <p className="font-sans text-[9px] font-semibold uppercase tracking-[0.24em] text-stone">
        {label}
      </p>
      <p className="mt-3 font-display text-5xl text-midnight">{value}</p>
      <p className="mt-2 text-xs leading-6 text-charcoal/60">{detail}</p>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="block border border-midnight/12 bg-white p-6 transition-colors hover:border-champagne"
      >
        {content}
      </Link>
    );
  }

  return <div className="border border-midnight/12 bg-white p-6">{content}</div>;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-champagne/15 text-champagne">
        {icon}
      </span>
      <h3 className="mt-5 font-display text-3xl text-midnight">{title}</h3>
      <p className="mt-3 max-w-md text-sm leading-7 text-charcoal/65">
        {description}
      </p>
      {action ? <div className="mt-7">{action}</div> : null}
    </div>
  );
}

export function DashboardSkeleton({ label = "Loading account" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-6">
      <span className="sr-only">{label}…</span>
      <div className="h-32 animate-pulse border border-midnight/10 bg-midnight/[0.04]" />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-36 animate-pulse border border-midnight/10 bg-white"
          />
        ))}
      </div>
      <div className="h-80 animate-pulse border border-midnight/10 bg-white" />
    </div>
  );
}

export default DashboardSection;