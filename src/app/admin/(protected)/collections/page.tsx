import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminCollectionsPage() {
  const { user } = await requireRole(["ADMIN"]);
  if (!user) redirect("/admin/gate");

  const artifacts = await prisma.artifact.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-medium text-[var(--text-primary)]">
        Collections ({artifacts.length})
      </h1>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)]/50 text-[var(--text-muted)]">
            <tr>
              <th className="p-3">Title</th>
              <th className="p-3">Category</th>
              <th className="p-3">Views</th>
              <th className="p-3">Audio Plays</th>
              <th className="p-3">Published</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]/30">
            {artifacts.map((a) => (
              <tr key={a.id}>
                <td className="p-3 font-medium text-[var(--text-primary)]">{a.title}</td>
                <td className="p-3 text-[var(--text-muted)]">{a.category}</td>
                <td className="p-3 text-[var(--text-muted)]">{a.viewCount}</td>
                <td className="p-3 text-[var(--text-muted)]">{a.audioPlayCount}</td>
                <td className="p-3 text-[var(--accent-cyan)]">{a.isPublished ? "Yes" : "Draft"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
