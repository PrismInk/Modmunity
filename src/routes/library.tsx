import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { useState, useEffect } from "react";
import { listItems } from "@/lib/items.functions";
import { ItemCard } from "@/components/item-card";
import { Search } from "lucide-react";

const searchSchema = z.object({
  q: z.string().optional().default(""),
  type: z.enum(["all", "game", "mod"]).optional().default("all"),
});

export const Route = createFileRoute("/library")({
  validateSearch: (s) => searchSchema.parse(s),
  head: () => ({
    meta: [
      { title: "Library — Modmunity" },
      {
        name: "description",
        content: "Search Modmunity's library of games and mods. Filter, browse, download.",
      },
    ],
  }),
  component: Library,
});

function Library() {
  const { q, type } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const [input, setInput] = useState(q);

  useEffect(() => setInput(q), [q]);

  const { data: items, isLoading } = useQuery({
    queryKey: ["items", type, q],
    queryFn: () => listItems({ data: { q, type } }),
  });

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <div className="border-b border-hairline pb-6 mb-8">
        <div className="text-xs uppercase tracking-[0.3em] text-primary">// archive</div>
        <h1 className="font-display text-5xl mt-2">Library</h1>
        <p className="mt-2 text-muted-foreground max-w-2xl">
          Every game and mod in the archive. Use the filters or search.
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-4 md:items-center md:justify-between mb-8">
        <div className="flex gap-1 border border-hairline p-1 w-fit">
          {(["all", "game", "mod"] as const).map((t) => (
            <button
              key={t}
              onClick={() => navigate({ search: { q, type: t } })}
              className={`px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] transition-colors ${
                type === t
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t === "all" ? "Everything" : t + "s"}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ search: { q: input, type } });
          }}
          className="flex items-center border border-hairline focus-within:border-primary bg-surface w-full md:w-96"
        >
          <div className="pl-3 text-muted-foreground">
            <Search className="h-4 w-4" />
          </div>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search titles, authors, tags…"
            className="flex-1 bg-transparent px-3 py-3 text-sm outline-none placeholder:text-muted-foreground"
          />
          <button
            type="submit"
            className="border-l border-hairline px-4 py-3 text-xs font-semibold uppercase tracking-[0.25em] hover:bg-primary hover:text-primary-foreground transition-colors"
          >
            Go
          </button>
        </form>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="border border-hairline bg-surface aspect-[16/13] slash-bg" />
          ))}
        </div>
      ) : items && items.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <div className="border border-hairline slash-bg p-16 text-center">
          <div className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            No results
          </div>
          <div className="font-display text-3xl mt-2">Nothing matches</div>
          <p className="mt-2 text-sm text-muted-foreground">
            Try a different search or{" "}
            <Link to="/library" search={{ q: "", type: "all" }} className="text-primary underline">
              clear filters
            </Link>
            .
          </p>
        </div>
      )}
    </div>
  );
}
