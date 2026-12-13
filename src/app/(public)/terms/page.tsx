import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-3xl font-medium text-[var(--text-primary)]">Terms &amp; Conditions</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-[var(--text-muted)]">
        <p>
          Online entry passes are valid strictly for single-use admission on the selected visit date and time slot at the Indian Naval Maritime Museum, Fort Kochi.
        </p>
        <p>
          Visitors must adhere to all museum security, photography, and heritage preservation guidelines, including no pets and no food or beverages inside bunker galleries.
        </p>
      </div>
    </div>
  );
}
