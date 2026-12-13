import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminVideosPage() {
  const { user } = await requireRole(["ADMIN"]);
  if (!user) redirect("/admin/gate");
  const videos = await prisma.video.findMany({ orderBy: { sortOrder: "asc" } });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-medium text-[var(--text-primary)]">Videos ({videos.length})</h1>
      <div className="grid gap-4 md:grid-cols-2">
        {videos.map((v) => (
          <Card key={v.id}>
            <h2 className="font-medium text-[var(--text-primary)]">{v.title}</h2>
            <p className="mt-1 text-xs text-[var(--accent-cyan)]">YouTube ID: {v.youtubeVideoId}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
