import Link from "next/link";
import { Ticket } from "lucide-react";

export function BookBannerSection() {
  return (
    <section className="border-b border-[var(--border-subtle)]/40 bg-[var(--bg-surface)] py-10">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--accent-cream)]">
            <Ticket className="h-5 w-5" strokeWidth={1.5} />
          </div>
          <div>
            <h2 className="font-display text-lg font-medium text-[var(--text-primary)]">
              Plan Your Visit
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Reserve your entry slot online and receive an instant QR entry pass.
            </p>
          </div>
        </div>

        <Link
          href="/book-ticket"
          className="inline-flex h-10 shrink-0 items-center rounded-lg bg-[var(--accent-gold)] px-5 text-sm font-medium text-[#0B132B] transition-colors hover:bg-[#b45309] hover:text-[var(--text-primary)]"
        >
          Book Tickets
        </Link>
      </div>
    </section>
  );
}
