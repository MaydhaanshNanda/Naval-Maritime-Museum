import { prisma } from "@/lib/db";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function VideosPage() {
  const videos = await prisma.video.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-medium uppercase tracking-wider text-[var(--accent-cream)]">Media</p>
      <h1 className="mt-1 font-display text-3xl font-medium text-[var(--text-primary)]">Museum Videos</h1>

      {videos.length === 0 ? (
        <Card className="mt-8 text-sm text-[var(--text-muted)]">No videos published yet.</Card>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {videos.map((v) => (
            <Card key={v.id} className="overflow-hidden p-0">
              <div className="aspect-video w-full bg-black">
                <iframe
                  title={v.title}
                  src={`https://www.youtube-nocookie.com/embed/${v.youtubeVideoId}?rel=0`}
                  className="h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <div className="p-5">
                <h2 className="font-display text-lg font-medium text-[var(--text-primary)]">{v.title}</h2>
                {v.caption && <p className="mt-1 text-sm text-[var(--text-muted)]">{v.caption}</p>}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
