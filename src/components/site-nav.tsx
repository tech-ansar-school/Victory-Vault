import { Link } from "@tanstack/react-router";

const links = [
  { to: "/", label: "Home" },
  { to: "/awards", label: "Awards" },
  { to: "/leaderboard", label: "Leaderboard" },
  { to: "/star-of-month", label: "Star of the Month" },
  { to: "/research", label: "Research" },
  { to: "/admin", label: "Admin" },
] as const;

export function SiteNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-2.5 group">
          <span className="font-display text-2xl font-semibold tracking-tight text-foreground">Ansar Victory Vault</span>
        </Link>
        <nav className="hidden md:flex items-center gap-1">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="px-3.5 py-2 text-sm text-muted-foreground rounded-md hover:text-foreground hover:bg-secondary transition-colors"
              activeProps={{ className: "px-3.5 py-2 text-sm rounded-md text-foreground bg-secondary font-medium" }}
              activeOptions={{ exact: l.to === "/" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border/60 bg-secondary/40">
      <div className="mx-auto max-w-7xl px-6 py-10 text-sm text-muted-foreground flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <p className="font-display text-lg text-foreground">Victory Portal</p>
        <p>© {new Date().getFullYear()} Student Achievement & Research Publication Portal</p>
      </div>
    </footer>
  );
}