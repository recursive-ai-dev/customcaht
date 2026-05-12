import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";

const nav = [
  { to: "/", label: "Home" },
  { to: "/characters", label: "Characters" },
  { to: "/gallery", label: "Gallery" },
  { to: "/chat", label: "Chat" },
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

  useEffect(() => {
    const segment = routeTitles[pathname] ?? "Home";
    document.title = `${segment} · CustomCaht`;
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
      <header
        className={[
          "sticky top-0 z-40 border-line border-b bg-paper/90 backdrop-blur-md transition-shadow duration-200",
          headerElevated ? "shadow-[0_8px_30px_-12px_rgb(15_20_25/0.18)]" : "shadow-none",
        ].join(" ")}
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <NavLink
            to="/"
            className="font-display text-xl font-semibold tracking-tight text-ink no-underline"
          >
            CustomCaht
          </NavLink>
          <nav className="flex flex-wrap gap-1">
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
        </div>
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
        <p className="font-medium text-ink/80">Stored only on this device — no network, no AI.</p>
        <p className="mt-2 text-xs text-muted/90">
          © {new Date().getFullYear()} CustomCaht · Runs offline after first load
        </p>
      </footer>
    </div>
  );
}
