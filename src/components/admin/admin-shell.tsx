import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Gauge,
  Trophy,
  Tag,
  Sparkle,
  BookOpen,
  ArrowLeft,
  SignOut,
  Users,
  ClockCounterClockwise,
  List,
  X,
} from "@phosphor-icons/react";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";

type NavItem = {
  to:
    | "/admin"
    | "/admin/award-names"
    | "/admin/awards"
    | "/admin/stars"
    | "/admin/research"
    | "/admin/students"
    | "/admin/users"
    | "/admin/logs";
  label: string;
  icon: typeof Gauge;
  exact?: boolean;
};

const items: NavItem[] = [
  { to: "/admin", label: "Overview", icon: Gauge, exact: true },
  { to: "/admin/students", label: "Students", icon: Users },
  { to: "/admin/award-names", label: "Award Names", icon: Tag },
  { to: "/admin/awards", label: "Awards", icon: Trophy },
  { to: "/admin/stars", label: "Star of Month", icon: Sparkle },
  { to: "/admin/research", label: "Research", icon: BookOpen },
];

export function AdminShell() {
  const path = useRouterState({ select: (r) => r.location.pathname });
  const currentUser = useStore((s) => s.user);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  // Close mobile drawer whenever the route changes
  useEffect(() => {
    setMobileOpen(false);
  }, [path]);

  // Close mobile drawer on desktop resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setMobileOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleLogout = async () => {
    localStorage.removeItem("customAdminUser");
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  const isAuthorized =
    currentUser && (currentUser.role === "admin" || currentUser.role === "super_admin");

  const visibleItems = [...items];
  if (isAuthorized) {
    visibleItems.push(
      { to: "/admin/users", label: "Users", icon: Users },
      { to: "/admin/logs", label: "Logs", icon: ClockCounterClockwise }
    );
  }

  const currentItem = visibleItems.find((it) =>
    it.exact ? path === it.to : path.startsWith(it.to)
  );
  const pageTitle = currentItem ? currentItem.label : "Console";

  const toggleSidebar = () => {
    if (window.innerWidth < 1024) {
      setMobileOpen((prev) => !prev);
    } else {
      setDesktopCollapsed((prev) => !prev);
    }
  };

  const renderSidebarContent = (isMobile: boolean) => (
    <div className="flex flex-col h-full bg-card">
      <div className="px-5 py-4 border-b border-border flex items-center justify-between shrink-0">
        <div>
          <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground font-semibold">
            Admin
          </p>
          <p className="font-display text-xl font-bold mt-0.5">Victory Console</p>
        </div>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setDesktopCollapsed(true)}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            title="Minimize sidebar"
            aria-label="Minimize sidebar"
          >
            <List className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {visibleItems.map((it) => {
          const active = it.exact ? path === it.to : path.startsWith(it.to);
          return (
            <Link
              key={it.to}
              to={it.to}
              onClick={() => {
                if (isMobile) setMobileOpen(false);
              }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                active
                  ? "bg-primary text-primary-foreground font-medium shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              }`}
            >
              <it.icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{it.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-border space-y-1 bg-card/50 shrink-0">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
        >
          <SignOut className="h-4 w-4 shrink-0" /> Log out
        </button>
        <Link
          to="/"
          onClick={() => {
            if (isMobile) setMobileOpen(false);
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" /> Back to site
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-secondary/20 relative">
      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-card border-r border-border shadow-2xl flex flex-col transition-transform duration-300 ease-in-out lg:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {renderSidebarContent(true)}
      </aside>

      {/* Desktop Sidebar (Collapsible) */}
      <aside
        className={`hidden lg:flex flex-col sticky top-0 h-screen border-r border-border bg-card z-30 shrink-0 transition-all duration-300 ease-in-out ${
          desktopCollapsed ? "w-0 overflow-hidden border-r-0" : "w-64"
        }`}
      >
        <div className="w-64 h-full flex flex-col">
          {renderSidebarContent(false)}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar with 3-line hamburger menu */}
        <header className="sticky top-0 z-20 h-14 bg-card/95 backdrop-blur-md border-b border-border flex items-center justify-between px-3 sm:px-6 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={toggleSidebar}
              className="h-9 w-9 rounded-lg border border-border bg-background hover:bg-secondary flex items-center justify-center text-foreground transition-colors shrink-0 shadow-xs focus:outline-none focus:ring-2 focus:ring-primary/20"
              title={desktopCollapsed ? "Expand sidebar" : "Minimize sidebar"}
              aria-label="Toggle navigation menu"
            >
              <List className="h-5 w-5" weight="bold" />
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-primary hidden sm:inline-block">
                Admin
              </span>
              <span className="text-muted-foreground hidden sm:inline-block">/</span>
              <span className="font-display text-base sm:text-lg font-bold text-foreground truncate">
                {pageTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {currentUser && (
              <span className="text-xs text-muted-foreground hidden md:inline-block truncate max-w-[200px]">
                {currentUser.email}
              </span>
            )}
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Back to site</span>
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors"
              title="Log out"
            >
              <SignOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}