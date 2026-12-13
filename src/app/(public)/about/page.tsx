import type { Metadata } from "next";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "About Us",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-xs font-medium uppercase tracking-wider text-[var(--accent-cream)]">
        INS Dronacharya · Fort Kochi
      </p>
      <h1 className="mt-2 font-display text-3xl font-medium text-[var(--text-primary)] sm:text-4xl">
        About the Museum
      </h1>
      <div className="mt-8 space-y-6 text-base leading-relaxed text-[var(--text-muted)]">
        <p>
          Located at Veli, Fort Kochi under the aegis of INS Dronacharya, the Indian Naval Maritime Museum preserves and showcases India&apos;s rich maritime heritage inside historic World War II coastal defence bunkers.
        </p>
        <p>
          Visitors can explore over sixty curated exhibits spanning ancient Indian seafaring traditions, naval artillery, radar systems, ceremonial uniforms, and detailed scale models of iconic warships including INS Vikrant (R11).
        </p>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        <Card>
          <h2 className="font-display text-lg font-medium text-[var(--text-primary)]">Historic Bunkers</h2>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Original coastal defence structures adapted into climate-protected exhibition galleries.
          </p>
        </Card>
        <Card>
          <h2 className="font-display text-lg font-medium text-[var(--text-primary)]">Audio-Guided Heritage</h2>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Every key exhibit features recorded audio narration with adjustable playback speeds.
          </p>
        </Card>
      </div>
    </div>
  );
}
