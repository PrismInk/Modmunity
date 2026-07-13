import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { listItems } from "@/lib/items.functions";
import { ItemCard } from "@/components/item-card";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const { data: items } = useQuery({
    queryKey: ["items", "home"],
    queryFn: () => listItems({ data: { q: "", type: "all" } }),
  });

  const featured = items?.slice(0, 6) ?? [];

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-hairline">
        <div className="mx-auto max-w-7xl px-6 py-24 grid md:grid-cols-12 gap-8 items-end">
          <div className="md:col-span-8">
            <div className="text-xs uppercase tracking-[0.4em] text-primary">
              // community archive — est. 2026
            </div>
            <h1 className="mt-6 font-display text-6xl md:text-8xl leading-[0.9]">
              Mods & games,
              <br />
              <span className="text-primary">served raw.</span>
            </h1>
            <p className="mt-6 max-w-xl text-muted-foreground text-lg">
              Modmunity is a curated library of game mods and downloadable games.
              Browse, read the release notes, look at screenshots, hit download. No fluff.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/library"
                className="border border-primary bg-primary text-primary-foreground px-6 py-3 text-xs font-semibold uppercase tracking-[0.25em] hover:bg-background hover:text-primary transition-colors"
              >
                Enter the library →
              </Link>
              <Link
                to="/library"
                search={{ type: "mod" } as never}
                className="border border-hairline px-6 py-3 text-xs font-semibold uppercase tracking-[0.25em] hover:border-primary hover:text-primary transition-colors"
              >
                Latest mods
              </Link>
            </div>
          </div>
          <div className="md:col-span-4">
            <div className="border border-hairline p-6 bg-surface">
              <div className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
                Archive stats
              </div>
              <div className="mt-4 grid grid-cols-2 gap-4">
                <Stat label="Releases" value={items?.length ?? 0} />
                <Stat
                  label="Games"
                  value={items?.filter((i) => i.type === "game").length ?? 0}
                />
                <Stat
                  label="Mods"
                  value={items?.filter((i) => i.type === "mod").length ?? 0}
                />
                <Stat
                  label="Downloads"
                  value={items?.reduce((s, i) => s + (i.download_count ?? 0), 0) ?? 0}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="flex items-end justify-between border-b border-hairline pb-4 mb-8">
          <div>
            <div className="text-xs uppercase tracking-[0.3em] text-primary">// latest drops</div>
            <h2 className="font-display text-4xl mt-2">Fresh in the archive</h2>
          </div>
          <Link
            to="/library"
            className="text-xs uppercase tracking-[0.25em] text-muted-foreground hover:text-primary"
          >
            Browse all →
          </Link>
        </div>

        {featured.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="border-l-2 border-primary pl-3">
      <div className="font-display text-3xl">{value}</div>
      <div className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground mt-1">
        {label}
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="border border-hairline slash-bg p-12 text-center">
      <div className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
        Archive empty
      </div>
      <div className="font-display text-2xl mt-2">Nothing here yet</div>
      <p className="mt-2 text-sm text-muted-foreground">
        An admin needs to upload the first game or mod.
      </p>
    </div>
  );
}
