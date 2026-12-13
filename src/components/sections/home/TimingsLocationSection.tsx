import { Card } from "@/components/ui/card";
import { Clock, MapPin } from "lucide-react";

export interface TimingsLocationProps {
  weekdays: string;
  weekends: string;
  statusNote: string;
  address: string;
  googleMapsEmbedUrl: string;
}

export function TimingsLocationSection({
  weekdays,
  weekends,
  statusNote,
  address,
  googleMapsEmbedUrl,
}: TimingsLocationProps) {
  return (
    <section className="border-t border-[var(--border-subtle)]/40 py-16 sm:py-20">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <Card className="flex flex-col justify-between space-y-6">
          <div>
            <div className="flex items-center gap-2 text-[var(--accent-cyan)]">
              <Clock className="h-5 w-5" strokeWidth={1.5} />
              <span className="text-xs font-medium uppercase tracking-wider">Museum Timings</span>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between border-b border-[var(--border-subtle)]/40 pb-2">
                <span className="text-[var(--text-muted)]">Monday – Friday</span>
                <span className="font-medium text-[var(--text-primary)]">{weekdays}</span>
              </div>
              <div className="flex justify-between border-b border-[var(--border-subtle)]/40 pb-2">
                <span className="text-[var(--text-muted)]">Saturday &amp; Sunday</span>
                <span className="font-medium text-[var(--text-primary)]">{weekends}</span>
              </div>
              <p className="text-xs text-[var(--accent-cream)]">{statusNote}</p>
            </div>
          </div>

          <div className="border-t border-[var(--border-subtle)]/40 pt-4">
            <div className="flex items-center gap-2 text-[var(--accent-cyan)]">
              <MapPin className="h-5 w-5" strokeWidth={1.5} />
              <span className="text-xs font-medium uppercase tracking-wider">Location</span>
            </div>
            <p className="mt-2 text-sm text-[var(--text-muted)]">{address}</p>
          </div>
        </Card>

        <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)]/60 bg-[var(--bg-surface)]">
          <iframe
            title="Indian Naval Maritime Museum Fort Kochi Map"
            src={googleMapsEmbedUrl}
            className="h-80 w-full border-0 lg:h-full"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </section>
  );
}
