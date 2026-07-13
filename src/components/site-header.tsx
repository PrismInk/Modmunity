import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function SiteHeader() {
  const navigate = useNavigate();
  const [email, setEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function load() {
      const { data } = await supabase.auth.getUser();
      if (!mounted) return;
      setEmail(data.user?.email ?? null);
      if (data.user) {
        const { data: roles } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", data.user.id);
        setIsAdmin(!!roles?.some((r) => r.role === "admin"));
      } else {
        setIsAdmin(false);
      }
    }
    load();
    const { data: sub } = supabase.auth.onAuthStateChange(() => load());
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  return (
    <header className="border-b border-hairline sticky top-0 z-40 backdrop-blur bg-background/85">
      <div className="mx-auto max-w-7xl px-6 h-16 flex items-center justify-between gap-6">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="h-8 w-8 bg-primary relative">
            <div className="absolute inset-0 slash-bg" />
          </div>
          <div className="leading-none">
            <div className="font-display text-2xl tracking-wider">MODMUNITY</div>
            <div className="text-[10px] uppercase tracking-[0.35em] text-muted-foreground">
              archive // v1
            </div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.25em]">
          <HeaderLink to="/">Home</HeaderLink>
          <HeaderLink to="/library">Library</HeaderLink>
          <HeaderLink to="/library" search={{ type: "game" }}>
            Games
          </HeaderLink>
          <HeaderLink to="/library" search={{ type: "mod" }}>
            Mods
          </HeaderLink>
        </nav>

        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.25em]">
          {email ? (
            <>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="border border-primary bg-primary text-primary-foreground px-3 py-2 hover:bg-background hover:text-primary transition-colors"
                >
                  Admin
                </Link>
              )}
              <button
                onClick={signOut}
                className="border border-hairline px-3 py-2 hover:border-primary hover:text-primary transition-colors"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              className="border border-hairline px-3 py-2 hover:border-primary hover:text-primary transition-colors"
            >
              Admin sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

function HeaderLink({
  to,
  search,
  children,
}: {
  to: string;
  search?: Record<string, unknown>;
  children: React.ReactNode;
}) {
  return (
    <Link
      to={to as never}
      search={search as never}
      activeProps={{ className: "text-primary" }}
      inactiveProps={{ className: "text-muted-foreground hover:text-foreground" }}
      className="px-3 py-2 transition-colors"
    >
      {children}
    </Link>
  );
}
