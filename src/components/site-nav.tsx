import { Link } from "@tanstack/react-router";
import { Trophy, Crown, Sparkle, BookOpen, ShieldStar } from "@phosphor-icons/react";

const links = [
  { to: "/awards", label: "Awards", icon: Trophy },
  { to: "/leaderboard", label: "Leaderboard", icon: Crown },
  { to: "/star-of-month", label: "Star of Month", icon: Sparkle },
  { to: "/research", label: "Research", icon: BookOpen },
] as const;

export function SiteNav() {
  return (
    <>
      {/* Top Header Bar */}
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-2xl transition-all">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 py-2.5 sm:py-3.5">
          {/* Brand Logo */}
          <Link to="/awards" className="flex items-center gap-3 group shrink-0">
            <img
              src="/ansar-logo.png"
              alt="Ansar English School Logo"
              className="h-10 sm:h-12 w-auto object-contain shrink-0 transition-transform group-hover:scale-102 dark:brightness-0 dark:invert"
            />
            <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-foreground group-hover:text-primary transition-colors whitespace-nowrap">
              Ansar Victory Vault
            </span>
          </Link>

          {/* Desktop Navigation Menu Links */}
          <nav className="hidden md:flex items-center gap-1.5 p-1 rounded-2xl bg-secondary/60 border border-border/60">
            {links.map((l) => {
              const Icon = l.icon;
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-muted-foreground rounded-xl hover:text-foreground hover:bg-background/80 transition-all border border-transparent"
                  activeProps={{
                    className:
                      "flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl text-primary bg-background border border-border shadow-xs",
                  }}
                >
                  <Icon className="h-4 w-4" />
                  <span>{l.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Floating Bottom Navigation Bar for Mobile */}
      <nav className="fixed bottom-3 left-3 right-3 z-50 md:hidden bg-background/95 backdrop-blur-2xl border border-border/80 rounded-2xl shadow-xl p-1.5 flex items-center justify-around">
        {links.map((l) => {
          const Icon = l.icon;
          return (
            <Link
              key={l.to}
              to={l.to}
              className="flex flex-col items-center gap-1 py-1.5 px-3 text-[10px] font-medium text-muted-foreground rounded-xl transition-all border border-transparent"
              activeProps={{
                className:
                  "flex flex-col items-center gap-1 py-1.5 px-3 text-[10px] font-bold text-primary border border-border/90 bg-card/70 rounded-xl shadow-xs",
              }}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{l.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-border/60 bg-secondary/40 pb-16 md:pb-6">
      <div className="mx-auto max-w-7xl px-6 py-8 text-sm text-muted-foreground flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src="/ansar-logo.png"
            alt="Ansar English School Logo"
            className="h-8 sm:h-9 w-auto object-contain dark:brightness-0 dark:invert"
          />
          <p className="font-display text-base sm:text-lg font-bold text-foreground">
            Ansar Victory Vault
          </p>
        </div>
        <p>© {new Date().getFullYear()} Student Achievement & Research Publication Portal</p>
      </div>
    </footer>
  );
}
