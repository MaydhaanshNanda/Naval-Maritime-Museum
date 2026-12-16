"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Anchor, Menu, X } from "lucide-react";

const PRIMARY_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/collections", label: "Collections" },
  { href: "/gallery", label: "Gallery" },
  { href: "/events", label: "Events" },
  { href: "/videos", label: "Videos" },
  { href: "/contact", label: "Contact" },
];

const DRAWER_EXTRA_LINKS = [
  { href: "/downloads", label: "Downloads" },
  { href: "/careers", label: "Careers" },
  { href: "/booking/recover", label: "Find Ticket" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const isHome = pathname === "/";

  return (
    <header
      className={
        isHome
          ? "fixed inset-x-0 top-0 z-40 bg-gradient-to-b from-[#0B132B]/60 to-transparent"
          : "sticky top-0 z-40 border-b border-[var(--border-subtle)]/50 bg-[var(--bg-surface)]/95 backdrop-blur-md"
      }
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 text-[var(--text-primary)]">
          <Anchor className="h-5 w-5 text-[var(--accent-cream)]" strokeWidth={1.5} />
          <span className="font-display text-sm font-medium tracking-wide sm:text-base">
            Indian Naval Maritime Museum
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary navigation">
          {PRIMARY_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--accent-cyan)]"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/book-ticket"
            className="inline-flex h-9 items-center rounded-lg bg-[var(--accent-gold)] px-4 text-sm font-medium text-[#0B132B] transition-colors hover:bg-[#b45309] hover:text-[var(--text-primary)]"
          >
            Book Tickets
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={open}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] md:hidden"
        >
          {open ? <X className="h-5 w-5" strokeWidth={1.5} /> : <Menu className="h-5 w-5" strokeWidth={1.5} />}
        </button>
      </div>

      {open && (
        <div className="border-t border-[var(--border-subtle)]/50 bg-[var(--bg-surface)] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-2" aria-label="Mobile navigation">
            {[...PRIMARY_LINKS, ...DRAWER_EXTRA_LINKS].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)]"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/book-ticket"
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex h-10 items-center justify-center rounded-lg bg-[var(--accent-gold)] px-4 text-sm font-medium text-[#0B132B]"
            >
              Book Tickets
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
