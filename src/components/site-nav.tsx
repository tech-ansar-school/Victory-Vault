import { Link } from "@tanstack/react-router";
import { Trophy, Crown, Sparkle, BookOpen, ShieldStar } from "@phosphor-icons/react";

const links = [
  { to: "/awards", label: "Awards", icon: Trophy },
  { to: "/leaderboard", label: "Leaderboard", icon: Crown },
  { to: "/star-of-month", label: "Star of Month", icon: Sparkle },
  { to: "/research", label: "Research", icon: BookOpen },
] as const;

const schoolWebsite = { label: "School Website", icon: ShieldStar };

export function SiteNav() {
  return (
    <>
      {/* Top Header Bar */}
      <header className="site-header sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-2xl transition-all">
        <div className="site-header__inner mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 py-2.5 sm:py-3.5">
          {/* Brand Logo */}
          <Link to="/awards" className="brand-lockup group flex items-center gap-3 shrink-0">
            <span className="brand-mark-wrap">
              <img
                src="/victory-logo.jpg"
                alt="Victory Vault - Ansar English School"
                className="brand-mark h-10 sm:h-12 w-14 sm:w-16 rounded-md object-cover object-center shrink-0"
              />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-lg sm:text-xl font-extrabold tracking-tight text-foreground group-hover:text-primary transition-colors whitespace-nowrap">
                Ansar Victory Vault
              </span>
              <span className="hidden sm:block text-[9px] uppercase tracking-[0.24em] font-bold text-muted-foreground">
                Student achievement portal
              </span>
            </span>
          </Link>

          {/* Desktop Navigation Menu Links */}
          <nav className="site-nav hidden md:flex items-center gap-1.5 p-1 rounded-2xl bg-secondary/60 border border-border/60">
            {links.map((l) => {
              const Icon = l.icon;
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  className="site-nav__link flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-muted-foreground rounded-xl hover:text-foreground hover:bg-background/80 transition-all border border-transparent"
                  activeProps={{
                    className:
                      "site-nav__link flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl text-primary bg-background border border-border shadow-xs",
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
    <footer className="site-footer mt-12 border-t border-border/60 pb-16 md:pb-6">
      <div className="mx-auto max-w-7xl px-6 py-10 sm:py-12">
        <div className="grid gap-8 md:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <img
                src="/victory-logo.jpg"
                alt="Victory Vault - Ansar English School"
                className="h-10 w-14 rounded-md object-cover object-center ring-1 ring-white/20"
              />
              <div>
                <p className="font-display text-lg font-extrabold text-white">Ansar Victory Vault</p>
                <p className="text-[10px] uppercase tracking-[0.22em] text-white/60">
                  Celebrate every achievement
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-6 text-white/70">
              A digital showcase of student excellence, school honours, monthly stars, and faculty research.
            </p>
          </div>

          <div>
            <p className="footer-heading">Explore</p>
            <div className="mt-3 grid gap-2 text-sm">
              {links.map((link) => (
                <Link key={link.to} to={link.to} className="footer-link">
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <p className="footer-heading">School portal</p>
            <p className="mt-3 text-sm leading-6 text-white/65">
              Ansar English School
              <br />
              Student Achievement & Research Publication Portal
            </p>
            <a
              href="https://ansarschool.in/"
              target="_blank"
              rel="noreferrer"
              className="footer-link mt-3 inline-flex items-center gap-2 text-sm font-semibold"
            >
              <schoolWebsite.icon className="h-4 w-4" />
              Visit School Website
            </a>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-white/15 pt-5 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Ansar English School. All rights reserved.</p>
          <p>Victory Vault</p>
        </div>
      </div>
    </footer>
  );
}
