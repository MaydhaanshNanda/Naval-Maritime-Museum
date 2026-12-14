import { Card } from "@/components/ui/card";
import { ExternalLink, Star } from "lucide-react";

const REVIEWS = [
  {
    author: "Arjun Menon",
    quote: "Well-preserved naval artifacts and informative historical galleries inside the historic Fort Kochi bunkers.",
  },
  {
    author: "Priya Nair",
    quote: "A must-visit for families and students. The INS Vikrant scale model and artillery exhibits stand out.",
  },
  {
    author: "Capt. R. Krishnan (Retd.)",
    quote: "Respectful tribute to Indian naval history with clear, engaging historical narratives.",
  },
];

export function ReviewsSection({ googleReviewsUrl }: { googleReviewsUrl?: string }) {
  return (
    <section className="border-t border-[var(--border-subtle)]/40 bg-[var(--bg-surface)]/50 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--accent-cream)]">
              Visitor Perspectives
            </p>
            <h2 className="mt-1 font-display text-2xl font-medium text-[var(--text-primary)]">
              What Our Visitors Say
            </h2>
          </div>
          {googleReviewsUrl && (
            <a
              href={googleReviewsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-cyan)] hover:underline"
            >
              View all reviews on Google
              <ExternalLink className="h-4 w-4" strokeWidth={1.5} />
            </a>
          )}
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {REVIEWS.map((r) => (
            <Card key={r.author} className="flex flex-col justify-between gap-4">
              <div className="flex gap-1 text-[var(--accent-cream)]" aria-label="5 out of 5 stars">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} className="h-4 w-4 fill-current" strokeWidth={1.5} />
                ))}
              </div>
              <p className="text-sm leading-relaxed text-[var(--text-muted)]">&ldquo;{r.quote}&rdquo;</p>
              <p className="text-xs font-medium text-[var(--text-primary)]">{r.author}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
