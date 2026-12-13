import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { Anchor } from "lucide-react";

const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/gate", label: "Gate Check-In" },
  { href: "/admin/bookings", label: "Bookings & Export" },
  { href: "/admin/pricing", label: "Ticket Pricing" },
  { href: "/admin/settings", label: "Site Settings" },
  { href: "/admin/collections", label: "Collections" },
  { href: "/admin/videos", label: "Videos" },
  { href: "/admin/events", label: "Events" },
  { href: "/admin/gallery", label: "Gallery" },
  { href: "/admin/downloads", label: "Downloads" },
  { href: "/admin/inquiries", label: "Inquiries" },
  { href: "/admin/careers", label: "Careers" },
  { href: "/admin/users", label: "Staff Users" },
];

const GATE_NAV = [
  { href: "/admin", label: "Today Summary" },
  { href: "/admin/gate", label: "Gate Check-In" },
];

export default async function AdminProtectedLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireRole(["ADMIN", "GATE_STAFF"]);
  if (!user) {
    redirect("/admin/login");
  }

  const navItems = user.role === "ADMIN" ? ADMIN_NAV : GATE_NAV;

  return (
    <div className="flex min-h-screen bg-[var(--bg-primary)]">
      <aside className="hidden w-64 shrink-0 border-r border-[var(--border-subtle)]/50 bg-[var(--bg-surface)] p-4 md:flex md:flex-col">
        <div className="flex items-center gap-2 px-2 py-3 text-[var(--accent-cream)]">
          <Anchor className="h-5 w-5" strokeWidth={1.5} />
          <span className="font-display text-sm font-medium">INMM Back Office</span>
        </div>

        <nav className="mt-4 flex-1 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block rounded-lg px-3 py-2 text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="border-t border-[var(--border-subtle)]/40 pt-4 text-xs text-[var(--text-muted)]">
          <p className="font-medium text-[var(--text-primary)]">{user.name}</p>
          <p className="mt-0.5">{user.role}</p>
          <form action="/api/auth/logout" method="POST" className="mt-3">
            <button
              type="submit"
              className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-left text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Sign Out
            </button>
          </form>
        </div>
      </aside>

      <div className="flex-1 overflow-auto p-6 lg:p-8">{children}</div>
    </div>
  );
}
