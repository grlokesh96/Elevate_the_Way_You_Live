import Link from "next/link";

import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  compact?: boolean;
}

/**
 * Original Elevora mark: an open architectural arch framing an abstract E.
 * The SVG is drawn in code so no third-party logo asset is required.
 */
export function Logo({ className, compact = false }: LogoProps) {
  return (
    <Link
      href="/"
      aria-label="Elevora — home"
      className={cn("group inline-flex items-center gap-3", className)}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 40 40"
        fill="none"
        className="h-9 w-9 shrink-0 text-champagne transition-transform duration-500 group-hover:-translate-y-0.5"
      >
        <path
          d="M7 34V18.5C7 11.6 12.6 6 19.5 6h1C27.4 6 33 11.6 33 18.5V34"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M13.5 29.5V15.5h13M13.5 22.5h9M13.5 29.5h13"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="square"
        />
        <path d="M4 34h32" stroke="currentColor" strokeWidth="1.4" />
      </svg>
      {compact ? null : (
        <span className="flex flex-col leading-none">
          <span className="font-sans text-[15px] font-medium tracking-[0.34em] text-ivory">
            ELEVORA
          </span>
          <span className="mt-1.5 font-sans text-[8px] tracking-[0.3em] text-stone">
            HYDERABAD
          </span>
        </span>
      )}
    </Link>
  );
}