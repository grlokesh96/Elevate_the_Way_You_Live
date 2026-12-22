"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth/auth-provider";
import {
  PRIMARY_NAV_LINKS,
  RESIDENCES_LINK,
  SCHEDULE_VISIT_LINK,
  SITE,
} from "@/constants/site";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();
  const { session } = useAuth();
  return (
    <Navigation
      key={pathname}
      pathname={pathname}
      signedIn={Boolean(session)}
    />
  );
}

function Navigation({
  pathname,
  signedIn,
}: {
  pathname: string;
  signedIn: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    let previous = Math.max(0, window.scrollY);
    let start = previous;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      if (y < previous || y <= header.offsetHeight) {
        start = y;
        header.removeAttribute("data-hidden");
      } else if (y - start > 12) {
        header.toggleAttribute("data-hidden", true);
      }
      header.toggleAttribute("data-scrolled", y > 24);
      previous = y;
    };
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const desktop = window.matchMedia?.("(min-width: 80rem)");
    const close = () => setIsOpen(false);
    desktop?.addEventListener("change", close);
    window.addEventListener("popstate", close);
    window.addEventListener("hashchange", close);
    window.addEventListener("pageshow", close);

    const firstLink = headerRef.current?.querySelector<HTMLElement>(
      "#mobile-navigation a[href]",
    );
    firstLink?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        toggleRef.current?.focus();
        return;
      }

      if (event.key !== "Tab") return;

      const focusable = [
        toggleRef.current,
        ...Array.from(
          headerRef.current?.querySelectorAll<HTMLElement>(
            "#mobile-navigation a[href], #mobile-navigation button:not([disabled])",
          ) ?? [],
        ),
      ].filter((element): element is HTMLElement => element !== null);

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      desktop?.removeEventListener("change", close);
      window.removeEventListener("popstate", close);
      window.removeEventListener("hashchange", close);
      window.removeEventListener("pageshow", close);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const closeMenu = () => setIsOpen(false);

  return (
    <>
      <div
        id="elevora-announcement"
        className="relative z-[60] hidden bg-champagne px-4 py-2 text-center font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-midnight sm:block"
      >
        Demonstration website — all properties and contact details are
        fictional.
      </div>
      <header
        ref={headerRef}
        className={cn(
          "inset-x-0 top-0 z-50 h-20 border-b transition-[translate,background-color,border-color] duration-200 focus-within:translate-y-0",
          isOpen
            ? "fixed z-[65] border-white/10 bg-midnight"
            : "sticky -mb-20 border-transparent bg-transparent data-[scrolled]:border-white/10 data-[scrolled]:bg-midnight data-[hidden]:-translate-y-full data-[hidden]:focus-within:translate-y-0",
        )}
      >
        <div className="mx-auto flex h-20 w-full max-w-[1440px] items-center justify-between px-6 sm:px-10 xl:px-4 2xl:px-10">
          <div onClickCapture={closeMenu}>
            <Logo />
          </div>

          <nav aria-label="Primary navigation" className="hidden xl:block">
            <ul className="flex items-center gap-2 2xl:gap-5">
              {PRIMARY_NAV_LINKS.map((link) => {
                const active = pathname === link.href;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "font-sans text-[11px] font-medium uppercase tracking-[0.12em] transition-colors duration-300",
                        active
                          ? "text-champagne"
                          : "text-ivory/75 hover:text-champagne",
                      )}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="hidden items-center gap-2 2xl:gap-4 xl:flex">
            {signedIn ? (
              <Link
                href="/dashboard"
                className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-ivory/75 transition-colors hover:text-champagne"
              >
                Dashboard
              </Link>
            ) : (
              <Link
                href="/login"
                className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-ivory/75 transition-colors hover:text-champagne"
              >
                Login
              </Link>
            )}
            <Button
              asChild
              variant="outline"
              size="sm"
              className="xl:px-3 2xl:px-5"
            >
              <Link href={SCHEDULE_VISIT_LINK.href}>
                {SCHEDULE_VISIT_LINK.label}
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="xl:px-3 2xl:px-5"
            >
              <Link href={RESIDENCES_LINK.href}>{RESIDENCES_LINK.label}</Link>
            </Button>
          </div>

          <button
            ref={toggleRef}
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center text-ivory transition-colors hover:text-champagne focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne xl:hidden"
            aria-label={
              isOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={isOpen}
            aria-controls="mobile-navigation"
            onClick={() => setIsOpen((open) => !open)}
          >
            {isOpen ? (
              <X aria-hidden="true" className="h-6 w-6" strokeWidth={1.4} />
            ) : (
              <Menu aria-hidden="true" className="h-6 w-6" strokeWidth={1.4} />
            )}
          </button>
        </div>

        {isOpen ? (
          <div
            id="mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="absolute inset-x-0 top-20 h-[calc(100dvh-5rem)] border-t border-white/10 bg-midnight xl:hidden"
          >
            <div className="flex h-full flex-col overflow-y-auto overscroll-contain px-6 pb-10 pt-6 sm:px-10">
              <nav aria-label="Mobile primary navigation">
                <ul>
                  {PRIMARY_NAV_LINKS.map((link) => {
                    const active = pathname === link.href;
                    return (
                      <li key={link.href} className="border-b border-white/10">
                        <Link
                          href={link.href}
                          onClick={closeMenu}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "block py-5 font-display text-4xl transition-colors",
                            active
                              ? "text-champagne"
                              : "text-ivory hover:text-champagne",
                          )}
                        >
                          {link.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              <div className="mt-10 grid gap-3">
                <Button asChild variant="default" size="lg">
                  <Link href={RESIDENCES_LINK.href} onClick={closeMenu}>
                    {RESIDENCES_LINK.label}
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href={SCHEDULE_VISIT_LINK.href} onClick={closeMenu}>
                    {SCHEDULE_VISIT_LINK.label}
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link
                    href={signedIn ? "/dashboard" : "/login"}
                    onClick={closeMenu}
                  >
                    {signedIn ? "My Dashboard" : "Login / Register"}
                  </Link>
                </Button>
              </div>

              <div className="mt-auto pt-12">
                <p className="font-sans text-[10px] uppercase tracking-[0.28em] text-stone">
                  {SITE.location}
                </p>
                <p className="mt-3 max-w-xs text-xs leading-6 text-ivory/50">
                  Demonstration website. All residences and data are fictional.
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </header>
    </>
  );
}
