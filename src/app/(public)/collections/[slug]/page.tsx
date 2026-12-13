import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { renderSafeMarkdown } from "@/lib/sanitize";
import { AudioGuidePlayer } from "@/components/sections/collections/AudioGuidePlayer";

export const dynamic = "force-dynamic";

export default async function CollectionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const artifact = await prisma.artifact.findFirst({
    where: { slug, isPublished: true },
  });

  if (!artifact) notFound();

  const safeHtml = renderSafeMarkdown(artifact.historyMarkdown);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        href="/collections"
        className="inline-flex items-center gap-2 text-sm font-medium text-[var(--accent-cyan)] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
        Back to Collections
      </Link>

      <h1 className="mt-6 font-display text-3xl font-medium text-[var(--text-primary)] sm:text-4xl">
        {artifact.title}
      </h1>

      <div className="relative mt-6 h-72 w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] sm:h-96">
        <Image
          src={artifact.imageUrl}
          alt={artifact.title}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 800px"
        />
      </div>

      {artifact.audioUrl && (
        <div className="mt-6">
          <AudioGuidePlayer audioUrl={artifact.audioUrl} slug={artifact.slug} />
        </div>
      )}

      <article
        className="prose prose-invert mt-8 max-w-none space-y-4 text-base leading-relaxed text-[var(--text-muted)]"
        dangerouslySetInnerHTML={{ __html: safeHtml }}
      />
    </div>
  );
}
