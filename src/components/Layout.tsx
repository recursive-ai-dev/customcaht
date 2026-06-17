import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";

const nav = [
  { to: "/", label: "Home", icon: "⌂" },
  { to: "/characters", label: "Characters", icon: "👤" },
  { to: "/gallery", label: "Gallery", icon: "🖼" },
  { to: "/chat", label: "Chat", icon: "💬" },
] as const;

const routeTitles: Record<string, string> = {
  "/": "Home",
  "/characters": "Characters",
  "/gallery": "Gallery",
  "/chat": "Chat",
};

export function Layout() {
  const { pathname } = useLocation();
  const [headerElevated, setHeaderElevated] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const segment = routeTitles[pathname] ?? "Home";
    document.title = `${segment} · CustomChat`;
  }, [pathname]);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setHeaderElevated(window.scrollY > 6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      {/* Desktop / Tablet header */}
      <header
        className={[
          "sticky top-0 z-40 border-line border-b bg-paper/90 backdrop-blur-md transition-shadow duration-200",
          headerElevated
            ? "shadow-[0_8px_30px_-12px_rgb(15_20_25/0.18)]"
            : "shadow-none",
        ].join(" ")}
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <NavLink
            to="/"
            className="font-display text-xl font-semibold tracking-tight text-ink no-underline"
          >
            CustomChat
          </NavLink>

          {/* Desktop nav */}
          <nav className="hidden flex-wrap gap-1 sm:flex" aria-label="Main navigation">
            {nav.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  [
                    "rounded-lg px-3 py-2 text-sm font-medium no-underline transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                    isActive
                      ? "bg-accent text-white"
                      : "text-muted hover:bg-paper-dim hover:text-ink",
                  ].join(" ")
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-ink transition hover:bg-paper-dim sm:hidden"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <span className="text-lg leading-none">✕</span>
            ) : (
              <span className="text-lg leading-none">☰</span>
            )}
          </button>
        </div>

        {/* Mobile dropdown menu */}
        {mobileMenuOpen && (
          <nav
            className="animate-fade-in border-line border-t bg-paper px-5 pb-4 pt-2 sm:hidden"
            aria-label="Mobile navigation"
          >
            <ul className="space-y-1">
              {nav.map(({ to, label, icon }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={to === "/"}
                    className={({ isActive }) =>
                      [
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium no-underline transition-colors",
                        isActive
                          ? "bg-accent text-white"
                          : "text-muted hover:bg-paper-dim hover:text-ink",
                      ].join(" ")
                    }
                  >
                    <span className="text-base">{icon}</span>
                    <span>{label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl flex-1 px-5 py-8 outline-none"
      >
        <div key={pathname} className="page-enter">
          <Outlet />
        </div>
      </main>

      <footer className="border-line border-t bg-paper/50 py-8 text-center text-sm text-muted">
        <p className="font-medium text-ink/80">
          Stored only on this device — no network, no AI.
        </p>
        <p className="mt-2 text-xs text-muted/90">
          © {new Date().getFullYear()} CustomChat · Runs offline after first load
        </p>
      </footer>
    </div>
  );
}
