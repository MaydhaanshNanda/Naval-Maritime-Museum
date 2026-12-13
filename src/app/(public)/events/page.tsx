import { prisma } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const now = new Date();
  const items = await prisma.event.findMany({
    where: {
      status: "PUBLISHED",
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    orderBy: [{ eventDate: "asc" }, { createdAt: "desc" }],
  });

  const events = items.filter((i) => i.type === "EVENT");
  const announcements = items.filter((i) => i.type === "ANNOUNCEMENT");

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-medium uppercase tracking-wider text-[var(--accent-cream)]">
        Schedule &amp; Notices
      </p>
      <h1 className="mt-1 font-display text-3xl font-medium text-[var(--text-primary)]">
        Major Events &amp; Announcements
      </h1>

      {announcements.length > 0 && (
        <div className="mt-8 space-y-4">
          <h2 className="font-display text-xl font-medium text-[var(--accent-cream)]">Announcements</h2>
          {announcements.map((a) => (
            <Card key={a.id} className="border-[var(--accent-cyan)]/40">
              <h3 className="font-medium text-[var(--text-primary)]">{a.title}</h3>
              <p className="mt-1 text-sm text-[var(--text-muted)]">{a.description}</p>
            </Card>
          ))}
        </div>
      )}

      <div className="mt-10 space-y-4">
        <h2 className="font-display text-xl font-medium text-[var(--text-primary)]">Upcoming Events</h2>
        {events.length === 0 ? (
          <Card className="text-sm text-[var(--text-muted)]">No upcoming events scheduled at this time.</Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {events.map((ev) => (
              <Card key={ev.id} className="space-y-3">
                {ev.eventDate && (
                  <Badge variant="cyan">{ev.eventDate.toISOString().slice(0, 10)}</Badge>
                )}
                <h3 className="font-display text-lg font-medium text-[var(--text-primary)]">{ev.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">{ev.description}</p>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
