import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { SiteHeader } from "@/components/site-header";
import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <div className="text-[8rem] leading-none font-display text-primary">404</div>
        <div className="mt-2 text-sm uppercase tracking-[0.3em] text-muted-foreground">
          Signal lost
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          This page isn't in the archive.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center border border-primary bg-primary px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-primary-foreground transition-colors hover:bg-background hover:text-primary"
          >
            Return to base
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <div className="text-xs uppercase tracking-[0.3em] text-primary">System fault</div>
        <h1 className="mt-3 text-2xl font-display">This page didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something broke on the wire. Retry or head back.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="border border-primary bg-primary px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-primary-foreground hover:bg-background hover:text-primary"
          >
            Retry
          </button>
          <a
            href="/"
            className="border border-hairline bg-transparent px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-foreground hover:border-primary hover:text-primary"
          >
            Home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Modmunity — Game mods & downloads" },
      {
        name: "description",
        content:
          "Modmunity is a community archive of game mods and full games. Browse, search, and download curated releases with notes and screenshots.",
      },
      { name: "author", content: "Modmunity" },
      { property: "og:title", content: "Modmunity — Game mods & downloads" },
      {
        property: "og:description",
        content: "Modmunity is a community archive of game mods and full games. Browse, search, and download curated releases with notes and screenshots.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#0f0f10" },
      { name: "twitter:title", content: "Modmunity — Game mods & downloads" },
      { name: "twitter:description", content: "Modmunity is a community archive of game mods and full games. Browse, search, and download curated releases with notes and screenshots." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/57c5bb6d-15a5-4bbd-887e-69933ea2a3e9/id-preview-7e50d1ad--402273f9-40d7-42ff-9a94-11dea1592685.lovable.app-1783967835161.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/57c5bb6d-15a5-4bbd-887e-69933ea2a3e9/id-preview-7e50d1ad--402273f9-40d7-42ff-9a94-11dea1592685.lovable.app-1783967835161.png" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Barlow+Condensed:wght@500;700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        router.invalidate();
        if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <SiteHeader />
        <main className="flex-1">
          <Outlet />
        </main>
        <footer className="border-t border-hairline mt-24">
          <div className="mx-auto max-w-7xl px-6 py-8 flex flex-wrap items-center justify-between gap-4 text-xs uppercase tracking-[0.25em] text-muted-foreground">
            <div className="flex items-center gap-3">
              <div className="h-3 w-3 bg-primary" />
              <span className="font-display text-lg text-foreground">Modmunity</span>
              <span>// community archive</span>
            </div>
            <div>© {new Date().getFullYear()} — All uploads by their respective authors.</div>
          </div>
        </footer>
      </div>
      <Toaster />
    </QueryClientProvider>
  );
}
