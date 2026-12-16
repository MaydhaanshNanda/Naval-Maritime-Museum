"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import {
  MotionNavigationMenu,
  MotionNavigationMenuContent,
  MotionNavigationMenuIndicator,
  MotionNavigationMenuItem,
  MotionNavigationMenuLink,
  MotionNavigationMenuList,
  MotionNavigationMenuTrigger,
} from "@/components/unlumen-ui/motion-navigation-menu";

const listHighlightClassName = "bg-[var(--accent-cyan)]/15 rounded-lg";
const contentHighlightClassName =
  "hover:bg-[var(--accent-cyan)]/15 hover:ring-1 hover:ring-[var(--accent-cyan)]/30 rounded-lg";

const MOBILE_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/collections", label: "Collections" },
  { href: "/gallery", label: "Gallery" },
  { href: "/events", label: "Events" },
  { href: "/videos", label: "Videos" },
  { href: "/downloads", label: "Downloads" },
  { href: "/careers", label: "Careers" },
  { href: "/booking/recover", label: "Find Ticket" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const isHome = pathname === "/";

  return (
    <header
      className={
        isHome
          ? "fixed inset-x-0 top-0 z-40 bg-gradient-to-b from-[#0B132B]/65 to-transparent"
          : "sticky top-0 z-40 border-b border-[var(--border-subtle)]/50 bg-[var(--bg-surface)]/95 backdrop-blur-md"
      }
    >
      <div className="flex h-16 w-full items-center justify-between px-4 sm:px-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3 text-[var(--text-primary)]">
          <Image
            src="/images/indian-navy-crest.png"
            alt="Indian Navy Crest"
            width={40}
            height={40}
            unoptimized
            className="h-10 w-10 object-contain"
          />
          <span className="font-display text-sm font-medium tracking-wide sm:text-base">
            Indian Naval Maritime Museum
          </span>
        </Link>

        <div className="hidden items-center gap-3 md:flex">
          <MotionNavigationMenu
            viewportClassName="bg-[var(--bg-surface)] border border-[var(--border-subtle)]/70 shadow-xl"
            springStiffness={350}
            springDamping={32}
          >
            <MotionNavigationMenuList highlightClassName={listHighlightClassName}>
              <MotionNavigationMenuItem>
                <MotionNavigationMenuLink href="/" className="px-3 py-2 text-sm font-medium">
                  Home
                </MotionNavigationMenuLink>
              </MotionNavigationMenuItem>

              <MotionNavigationMenuItem>
                <MotionNavigationMenuLink href="/about" className="px-3 py-2 text-sm font-medium">
                  About
                </MotionNavigationMenuLink>
              </MotionNavigationMenuItem>

              <MotionNavigationMenuItem value="explore">
                <MotionNavigationMenuTrigger>Explore</MotionNavigationMenuTrigger>
                <MotionNavigationMenuContent highlightClassName={contentHighlightClassName}>
                  <div className="grid w-[380px] grid-cols-2 gap-1">
                    <MotionNavigationMenuLink href="/collections">
                      <span className="text-sm font-medium text-[var(--text-primary)]">Collections</span>
                      <span className="text-xs text-[var(--text-muted)]">Browse 64 naval artifacts.</span>
                    </MotionNavigationMenuLink>
                    <MotionNavigationMenuLink href="/gallery">
                      <span className="text-sm font-medium text-[var(--text-primary)]">Gallery</span>
                      <span className="text-xs text-[var(--text-muted)]">Photos from Fort Kochi.</span>
                    </MotionNavigationMenuLink>
                    <MotionNavigationMenuLink href="/events">
                      <span className="text-sm font-medium text-[var(--text-primary)]">Events</span>
                      <span className="text-xs text-[var(--text-muted)]">Exhibitions &amp; notices.</span>
                    </MotionNavigationMenuLink>
                    <MotionNavigationMenuLink href="/videos">
                      <span className="text-sm font-medium text-[var(--text-primary)]">Videos</span>
                      <span className="text-xs text-[var(--text-muted)]">Official naval media.</span>
                    </MotionNavigationMenuLink>
                    <MotionNavigationMenuLink href="/downloads">
                      <span className="text-sm font-medium text-[var(--text-primary)]">Downloads</span>
                      <span className="text-xs text-[var(--text-muted)]">Brochures &amp; circulars.</span>
                    </MotionNavigationMenuLink>
                    <MotionNavigationMenuLink href="/careers">
                      <span className="text-sm font-medium text-[var(--text-primary)]">Careers</span>
                      <span className="text-xs text-[var(--text-muted)]">Join the museum team.</span>
                    </MotionNavigationMenuLink>
                  </div>
                </MotionNavigationMenuContent>
              </MotionNavigationMenuItem>

              <MotionNavigationMenuIndicator />

              <MotionNavigationMenuItem value="contact">
                <MotionNavigationMenuTrigger>Contact</MotionNavigationMenuTrigger>
                <MotionNavigationMenuContent highlightClassName={contentHighlightClassName}>
                  <div className="grid w-[340px] grid-cols-1 gap-1">
                    <MotionNavigationMenuLink href="/contact">
                      <span className="text-sm font-medium text-[var(--text-primary)]">Contact &amp; Directions</span>
                      <span className="text-xs text-[var(--text-muted)]">Fort Kochi address, phone &amp; inquiry form.</span>
                    </MotionNavigationMenuLink>
                    <MotionNavigationMenuLink href="/contact">
                      <span className="text-sm font-medium text-[var(--text-primary)]">School &amp; Group Visits</span>
                      <span className="text-xs text-[var(--text-muted)]">Plan educational or large group tours.</span>
                    </MotionNavigationMenuLink>
                    <MotionNavigationMenuLink href="/booking/recover">
                      <span className="text-sm font-medium text-[var(--text-primary)]">Find / Resend Ticket</span>
                      <span className="text-xs text-[var(--text-muted)]">Recover your QR pass &amp; PDF receipt.</span>
                    </MotionNavigationMenuLink>
                  </div>
                </MotionNavigationMenuContent>
              </MotionNavigationMenuItem>
            </MotionNavigationMenuList>
          </MotionNavigationMenu>

          <Link
            href="/book-ticket"
            className="inline-flex h-9 items-center rounded-lg bg-[var(--accent-gold)] px-4 text-sm font-medium text-[#0B132B] transition-colors hover:bg-[#b45309] hover:text-[var(--text-primary)]"
          >
            Book Tickets
          </Link>
        </div>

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
            {MOBILE_LINKS.map((link) => (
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
