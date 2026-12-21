"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  ChevronRight,
  Heart,
  LayoutDashboard,
  LogOut,
  Mail,
  Settings,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { useEffect } from "react";

import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth/auth-provider";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Saved Properties", href: "/wishlist", icon: Heart },
  { label: "Enquiries", href: "/dashboard/enquiries", icon: Mail },
  { label: "Scheduled Visits", href: "/dashboard/bookings", icon: CalendarDays },
  { label: "EMI Calculator", href: "/emi-calculator", icon: BarChart3 },
  { label: "Interior Tour", href: "/virtual-tour", icon: Sparkles },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { session, profile, loading, signOut, mode } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !session) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [loading, pathname, router, session]);

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
    router.refresh();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f5f1ea] px-6 pb-20 pt-32">
        <div className="mx-auto max-w-[1440px]">
          <div className="h-10 w-64 animate-pulse bg-midnight/10" />
          <div className="mt-10 h-96 animate-pulse border border-midnight/10 bg-white" />
        </div>
      </div>
    );
  }

  if (!session || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f1ea] px-6">
        <p className="text-sm text-charcoal/70">
          Redirecting to sign in…
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f1ea]">
      <div className="border-b border-midnight/10 bg-midnight text-ivory">
        <div className="mx-auto flex h-20 max-w-[1560px] items-center justify-between px-6 sm:px-10 lg:px-16">
          <div className="flex items-center gap-5">
            <Logo />
            <span className="hidden h-6 w-px bg-white/15 sm:block" />
            <span className="hidden font-sans text-[10px] uppercase tracking-[0.24em] text-ivory/55 sm:block">
              Customer dashboard
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-2 text-xs text-ivory/65 md:flex">
              <UserRound aria-hidden="true" className="h-4 w-4 text-champagne" />
              {profile.fullName}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSignOut}
            >
              <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
              Sign out
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1560px] gap-8 px-6 py-10 sm:px-10 lg:grid-cols-12 lg:px-16">
        <aside className="lg:col-span-3 xl:col-span-2">
          <div className="border border-midnight/12 bg-white p-5">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-champagne/20 font-display text-xl text-midnight">
                {profile.fullName.charAt(0)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-midnight">
                  {profile.fullName}
                </p>
                <p className="mt-1 truncate text-[10px] uppercase tracking-[0.16em] text-stone">
                  {profile.email}
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 border border-midnight/15 px-2.5 py-1.5 font-sans text-[8px] font-semibold uppercase tracking-[0.18em] text-charcoal/70">
                <ShieldCheck aria-hidden="true" className="h-3 w-3 text-champagne" />
                {profile.role}
              </span>
              {profile.isDemo ? (
                <span className="border border-champagne/50 bg-champagne/10 px-2.5 py-1.5 font-sans text-[8px] font-semibold uppercase tracking-[0.18em] text-charcoal">
                  Local demo
                </span>
              ) : (
                <span className="border border-midnight/15 px-2.5 py-1.5 font-sans text-[8px] font-semibold uppercase tracking-[0.18em] text-charcoal/70">
                  Supabase
                </span>
              )}
            </div>
            {mode === "local" ? (
              <p className="mt-4 text-[10px] leading-5 text-charcoal/55">
                Demo account data is isolated to this profile in this browser.
              </p>
            ) : null}
          </div>

          <nav aria-label="Dashboard navigation" className="mt-4 border border-midnight/12 bg-white">
            <ul>
              {NAV_ITEMS.map((item) => {
                const active =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname === item.href;
                const Icon = item.icon;
                return (
                  <li key={item.href} className="border-b border-midnight/10 last:border-b-0">
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 px-5 py-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors",
                        active
                          ? "bg-midnight text-champagne"
                          : "text-charcoal/70 hover:bg-midnight/[0.03] hover:text-midnight",
                      )}
                    >
                      <Icon aria-hidden="true" className="h-4 w-4" />
                      <span className="flex-1">{item.label}</span>
                      <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        <div className="min-w-0 lg:col-span-9 xl:col-span-10">{children}</div>
      </div>
    </div>
  );
}

export default DashboardShell;