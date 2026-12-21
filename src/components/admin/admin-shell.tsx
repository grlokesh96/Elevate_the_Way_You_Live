"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Building2,
  CalendarDays,
  ChevronRight,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Mail,
  ShieldCheck,
  Users,
  Home,
} from "lucide-react";
import { useEffect } from "react";

import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth/auth-provider";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "Properties", href: "/admin/properties", icon: Building2 },
  { label: "Projects", href: "/admin/projects", icon: FolderKanban },
  { label: "Apartments", href: "/admin/apartments", icon: Home },
  { label: "Bookings", href: "/admin/bookings", icon: CalendarDays },
  { label: "Enquiries", href: "/admin/enquiries", icon: Mail },
  { label: "Customers", href: "/admin/customers", icon: Users },
  { label: "Amenities & Content", href: "/admin/content", icon: BarChart3 },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { session, profile, loading, signOut, mode } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!session) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (profile?.role !== "admin") {
      router.replace("/dashboard");
    }
  }, [loading, pathname, profile?.role, router, session]);

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
    router.refresh();
  };

  if (loading || !session || profile?.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f1ea] px-6">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-midnight/15 border-t-champagne" />
          <p className="mt-5 text-sm text-charcoal/70">
            {loading
              ? "Checking administrator access…"
              : !session
                ? "Redirecting to sign in…"
                : "Administrator access required. Redirecting…"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f1ea]">
      <div className="border-b border-midnight/10 bg-midnight text-ivory">
        <div className="mx-auto flex h-20 max-w-[1600px] items-center justify-between px-6 sm:px-10 lg:px-16">
          <div className="flex items-center gap-5">
            <Logo />
            <span className="hidden h-6 w-px bg-white/15 sm:block" />
            <span className="hidden font-sans text-[10px] uppercase tracking-[0.24em] text-champagne sm:block">
              Admin console
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-2 text-xs text-ivory/65 md:flex">
              <ShieldCheck aria-hidden="true" className="h-4 w-4 text-champagne" />
              {profile.fullName} · {mode === "local" ? "Local admin" : "Supabase admin"}
            </span>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard">Customer view</Link>
            </Button>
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

      <div className="mx-auto grid max-w-[1600px] gap-8 px-6 py-10 sm:px-10 lg:grid-cols-12 lg:px-16">
        <aside className="lg:col-span-3 xl:col-span-2">
          <div className="border border-midnight/12 bg-white p-5">
            <p className="font-sans text-[9px] font-semibold uppercase tracking-[0.26em] text-stone">
              Administrator
            </p>
            <p className="mt-2 truncate text-sm text-midnight">
              {profile.email}
            </p>
            <p className="mt-2 text-[10px] leading-5 text-charcoal/55">
              {mode === "local"
                ? "Local demo admin. Changes are stored in this browser and reflected in public pages."
                : "Supabase admin. Writes are authorized by database policies."}
            </p>
          </div>
          <nav aria-label="Admin navigation" className="mt-4 border border-midnight/12 bg-white">
            <ul>
              {ADMIN_NAV.map((item) => {
                const active = pathname === item.href;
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

export default AdminShell;