import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border-subtle)]/50 bg-[var(--bg-surface)] text-[var(--text-muted)]">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5 text-[var(--text-primary)]">
            <Image src="/images/indian-navy-crest.png" alt="Indian Navy" width={28} height={28} unoptimized className="h-7 w-7 object-contain" />
            <span className="font-display text-sm font-medium">Indian Naval Maritime Museum</span>
          </div>
          <p className="text-xs leading-relaxed">
            Preserving India&apos;s maritime heritage inside historic coastal bunkers at Fort Kochi, Kerala.
          </p>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-medium uppercase tracking-wider text-[var(--accent-cream)]">Explore</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/collections" className="hover:text-[var(--accent-cyan)]">Collections</Link></li>
            <li><Link href="/gallery" className="hover:text-[var(--accent-cyan)]">Gallery</Link></li>
            <li><Link href="/events" className="hover:text-[var(--accent-cyan)]">Events</Link></li>
            <li><Link href="/videos" className="hover:text-[var(--accent-cyan)]">Videos</Link></li>
            <li><Link href="/downloads" className="hover:text-[var(--accent-cyan)]">Downloads</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-medium uppercase tracking-wider text-[var(--accent-cream)]">Visitor Info</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/book-ticket" className="hover:text-[var(--accent-cyan)]">Book Tickets</Link></li>
            <li><Link href="/booking/recover" className="hover:text-[var(--accent-cyan)]">Find / Resend Ticket</Link></li>
            <li><Link href="/careers" className="hover:text-[var(--accent-cyan)]">Careers</Link></li>
            <li><Link href="/privacy-policy" className="hover:text-[var(--accent-cyan)]">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-[var(--accent-cyan)]">Terms &amp; Conditions</Link></li>
            <li><Link href="/refund-policy" className="hover:text-[var(--accent-cyan)]">Refund Policy</Link></li>
          </ul>
        </div>

        <div className="space-y-2.5 text-sm">
          <h3 className="mb-3 text-xs font-medium uppercase tracking-wider text-[var(--accent-cream)]">Contact</h3>
          <p className="flex items-start gap-2 text-xs">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-cyan)]" strokeWidth={1.5} />
            <span>K.J. Herschel Road, Veli, Fort Kochi, Kerala 682001</span>
          </p>
          <p className="flex items-center gap-2 text-xs">
            <Phone className="h-4 w-4 shrink-0 text-[var(--accent-cyan)]" strokeWidth={1.5} />
            <a href="tel:+919074102135" className="hover:text-[var(--accent-cyan)]">+91 9074102135</a>
          </p>
          <p className="flex items-center gap-2 text-xs">
            <Mail className="h-4 w-4 shrink-0 text-[var(--accent-cyan)]" strokeWidth={1.5} />
            <a href="mailto:indiannavymuseum@gmail.com" className="hover:text-[var(--accent-cyan)]">indiannavymuseum@gmail.com</a>
          </p>
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)]/40 py-4 text-center text-xs text-[var(--text-muted)]/80">
        © {new Date().getFullYear()} Indian Naval Maritime Museum, Fort Kochi. All rights reserved.
      </div>
    </footer>
  );
}
