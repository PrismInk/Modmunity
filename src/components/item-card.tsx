import { Link } from "@tanstack/react-router";

export interface ItemCardData {
  id: string;
  type: "game" | "mod";
  title: string;
  slug: string;
  tagline: string | null;
  author: string | null;
  version: string | null;
  cover_image_url: string | null;
  download_count: number;
}

export function ItemCard({ item }: { item: ItemCardData }) {
  return (
    <Link
      to="/library/$slug"
      params={{ slug: item.slug }}
      className="group block border border-hairline bg-surface hover:border-primary transition-colors"
    >
      <div className="relative aspect-[16/10] bg-background overflow-hidden border-b border-hairline">
        {item.cover_image_url ? (
          <img
            src={item.cover_image_url}
            alt={item.title}
            className="h-full w-full object-cover grayscale-[10%] group-hover:grayscale-0 transition-all group-hover:scale-[1.02]"
            loading="lazy"
          />
        ) : (
          <div className="h-full w-full slash-bg flex items-center justify-center">
            <span className="font-display text-4xl text-muted-foreground">{item.title[0]}</span>
          </div>
        )}
        <div className="absolute top-0 left-0 bg-primary text-primary-foreground px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.25em]">
          {item.type}
        </div>
        {item.version && (
          <div className="absolute top-0 right-0 border-l border-b border-hairline bg-background/80 px-3 py-1 text-[10px] font-mono">
            v{item.version}
          </div>
        )}
      </div>
      <div className="p-4">
        <div className="font-display text-xl leading-tight group-hover:text-primary transition-colors">
          {item.title}
        </div>
        {item.tagline && (
          <div className="mt-1 text-sm text-muted-foreground line-clamp-2">{item.tagline}</div>
        )}
        <div className="mt-3 flex items-center justify-between text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
          <span>{item.author ?? "unknown"}</span>
          <span>{item.download_count} dl</span>
        </div>
      </div>
    </Link>
  );
}
