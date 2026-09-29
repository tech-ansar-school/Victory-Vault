import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  Gauge, Trophy, Tag, Sparkle, BookOpen, ArrowLeft, SignOut, Users, ClockCounterClockwise,
} from "@phosphor-icons/react";
import { useStore } from "@/lib/store";

type NavItem = {
  to: "/admin" | "/admin/award-names" | "/admin/awards" | "/admin/stars" | "/admin/research" | "/admin/students" | "/admin/users" | "/admin/logs";
  label: string;
  icon: typeof Gauge;
  exact?: boolean;
};

const items: NavItem[] = [
  { to: "/admin",             label: "Overview",      icon: Gauge, exact: true },
  { to: "/admin/students",    label: "Students",      icon: Users },
  { to: "/admin/award-names", label: "Award Names",   icon: Tag },
  { to: "/admin/awards",     label: "Awards",        icon: Trophy },
  { to: "/admin/stars",      label: "Star of Month", icon: Sparkle },
  { to: "/admin/research",   label: "Research",      icon: BookOpen },
];

export function AdminShell() {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const currentUser = useStore((s) => s.user);

  const handleLogout = () => {
    localStorage.removeItem("customAdminUser");
    window.location.href = "/login";
  };

  const isAuthorized = currentUser && (currentUser.role === "admin" || currentUser.role === "super_admin");

  const visibleItems = [...items];
  if (isAuthorized) {
    visibleItems.push(
      { to: "/admin/users", label: "Users", icon: Users },
      { to: "/admin/logs", label: "Logs", icon: ClockCounterClockwise }
    );
  }

  return (
    <div className="min-h-screen flex bg-secondary/20">
      <aside className="w-64 shrink-0 border-r border-border bg-card flex flex-col sticky top-0 h-screen z-30">
        <div className="px-5 py-5 border-b border-border">
          <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Admin</p>
          <p className="font-display text-2xl mt-1">Victory Console</p>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleItems.map((it) => {
            const active = it.exact ? path === it.to : path.startsWith(it.to);
            return (
              <Link
                key={it.to}
                to={it.to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground font-medium"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                }`}
              >
                <it.icon className="h-4 w-4" />
                {it.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border space-y-2">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-secondary"
          >
            <SignOut className="h-3.5 w-3.5" /> Log out
          </button>
          <Link
            to="/"
            className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-secondary"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to site
          </Link>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
    </div>
  );
}