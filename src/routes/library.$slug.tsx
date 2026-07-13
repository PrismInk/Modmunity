import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { getItemBySlug, getDownloadUrl } from "@/lib/items.functions";
import { Download, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/library/$slug")({
  loader: async ({ params }) => {
    const item = await getItemBySlug({ data: { slug: params.slug } });
    if (!item) throw notFound();
    return item;
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Not found — Modmunity" }, { name: "robots", content: "noindex" }] };
    }
    return {
      meta: [
        { title: `${loaderData.title} — Modmunity` },
        {
          name: "description",
          content:
            loaderData.tagline ??
            loaderData.description?.slice(0, 160) ??
            `${loaderData.title} on Modmunity`,
        },
        { property: "og:title", content: loaderData.title },
        {
          property: "og:description",
          content: loaderData.tagline ?? `${loaderData.title} on Modmunity`,
        },
        ...(loaderData.cover_image_url
          ? [{ property: "og:image", content: loaderData.cover_image_url }]
          : []),
      ],
    };
  },
  component: ItemPage,
});

function ItemPage() {
  const slug = Route.useParams().slug;
  const { data: item } = useQuery({
    queryKey: ["item", slug],
    queryFn: () => getItemBySlug({ data: { slug } }),
    initialData: Route.useLoaderData(),
  });
  const [activeImage, setActiveImage] = useState(0);
  const [downloading, setDownloading] = useState(false);

  if (!item) return null;

  const gallery: { image_url: string; caption: string | null }[] = [
    ...(item.cover_image_url ? [{ image_url: item.cover_image_url, caption: "Cover" as string | null }] : []),
    ...item.images.map((i: { image_url: string; caption: string | null }) => ({
      image_url: i.image_url,
      caption: i.caption,
    })),
  ];

  async function handleDownload() {
    if (!item?.download_url) {
      toast.error("No download available yet.");
      return;
    }
    setDownloading(true);
    try {
      const { url } = await getDownloadUrl({ data: { id: item.id } });
      if (!url) throw new Error("No download URL");
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Download failed");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <article className="mx-auto max-w-6xl px-6 py-10">
      <Link
        to="/library"
        className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-muted-foreground hover:text-primary"
      >
        <ArrowLeft className="h-3 w-3" /> Back to library
      </Link>

      <header className="mt-6 border-b border-hairline pb-8">
        <div className="flex items-center gap-3 text-xs uppercase tracking-[0.3em]">
          <span className="bg-primary text-primary-foreground px-2 py-1">{item.type}</span>
          {item.version && <span className="text-muted-foreground">v{item.version}</span>}
          {item.author && <span className="text-muted-foreground">by {item.author}</span>}
        </div>
        <h1 className="font-display text-5xl md:text-7xl mt-4 leading-[0.95]">{item.title}</h1>
        {item.tagline && (
          <p className="mt-4 text-lg text-muted-foreground max-w-3xl">{item.tagline}</p>
        )}
      </header>

      <div className="grid lg:grid-cols-3 gap-10 mt-10">
        <div className="lg:col-span-2 space-y-8">
          {gallery.length > 0 && (
            <div>
              <div className="border border-hairline bg-surface aspect-[16/9] overflow-hidden">
                <img
                  src={gallery[activeImage].image_url}
                  alt={gallery[activeImage].caption ?? item.title}
                  className="h-full w-full object-cover"
                />
              </div>
              {gallery.length > 1 && (
                <div className="mt-3 grid grid-cols-5 gap-2">
                  {gallery.map((g, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveImage(i)}
                      className={`aspect-video border overflow-hidden ${
                        i === activeImage
                          ? "border-primary"
                          : "border-hairline hover:border-primary"
                      }`}
                    >
                      <img src={g.image_url} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {item.description && (
            <section>
              <SectionHeader label="Description" />
              <div className="prose-invert whitespace-pre-wrap text-foreground/90 leading-relaxed">
                {item.description}
              </div>
            </section>
          )}

          {item.notes && (
            <section>
              <SectionHeader label="Release notes" />
              <div className="border-l-2 border-primary pl-4 whitespace-pre-wrap font-mono text-sm text-foreground/90 leading-relaxed">
                {item.notes}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-4">
          <div className="border border-hairline bg-surface p-6 sticky top-24">
            <button
              onClick={handleDownload}
              disabled={downloading || !item.download_url}
              className="w-full border border-primary bg-primary text-primary-foreground px-4 py-4 text-sm font-semibold uppercase tracking-[0.25em] hover:bg-background hover:text-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
            >
              <Download className="h-4 w-4" />
              {downloading ? "Preparing…" : item.download_url ? "Download" : "Unavailable"}
            </button>
            <dl className="mt-6 space-y-3 text-sm">
              <Meta label="Type" value={item.type} />
              {item.version && <Meta label="Version" value={item.version} />}
              {item.author && <Meta label="Author" value={item.author} />}
              {item.file_size_bytes ? (
                <Meta label="Size" value={formatBytes(item.file_size_bytes)} />
              ) : null}
              <Meta
                label="Added"
                value={new Date(item.created_at).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              />
              <Meta label="Downloads" value={String(item.download_count)} />
            </dl>
          </div>
        </aside>
      </div>
    </article>
  );
}

function SectionHeader({ label }: { label: string }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <div className="h-2 w-2 bg-primary" />
      <div className="text-xs uppercase tracking-[0.3em] text-primary">// {label}</div>
      <div className="flex-1 h-px bg-hairline" />
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-baseline gap-4 border-b border-hairline pb-2">
      <dt className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">{label}</dt>
      <dd className="font-mono text-sm text-foreground truncate">{value}</dd>
    </div>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}
