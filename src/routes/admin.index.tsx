import { createFileRoute, Link } from "@tanstack/react-router";
import { useStore } from "@/lib/store";
import {
  Trophy,
  Sparkle,
  BookOpen,
  Tag,
  ArrowRight,
  LockKey,
  Users,
  ClockCounterClockwise,
} from "@phosphor-icons/react";

export const Route = createFileRoute("/admin/")({
  component: AdminOverview,
});

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="p-6 rounded-xl border border-border bg-card">
      <div className="font-display text-4xl" style={{ color: "var(--emerald-deep)" }}>
        {value}
      </div>
      <div className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
    </div>
  );
}

function AdminOverview() {
  const { awardNames, awards, stars, papers, user, adminUsers, actionLogs } = useStore((s) => s);
  const pending = papers.filter((p) => p.status === "pending");

  const isAuthorized = user && (user.role === "admin" || user.role === "super_admin");

  const tiles: {
    to:
      | "/admin"
      | "/admin/award-names"
      | "/admin/awards"
      | "/admin/stars"
      | "/admin/research"
      | "/admin/students"
      | "/admin/users"
      | "/admin/logs";
    icon: any;
    title: string;
    body: string;
    count: number;
  }[] = [
    {
      to: "/admin/award-names",
      icon: Tag,
      title: "Award Names",
      body: "Manage the master list of Award Names (e.g., Arts Fest).",
      count: awardNames.length,
    },
    {
      to: "/admin/awards",
      icon: Trophy,
      title: "Awards",
      body: "Add winners under any award name.",
      count: awards.length,
    },
    {
      to: "/admin/stars",
      icon: Sparkle,
      title: "Star of the Month",
      body: "Manage monthly spotlights per division.",
      count: stars.length,
    },
    {
      to: "/admin/research",
      icon: BookOpen,
      title: "Research",
      body: "Submit, review and publish papers.",
      count: papers.length,
    },
  ];

  if (isAuthorized) {
    tiles.push(
      {
        to: "/admin/users" as const,
        icon: Users,
        title: "Users",
        body: "Manage school console admin and teacher accounts.",
        count: adminUsers.length,
      },
      {
        to: "/admin/logs" as const,
        icon: ClockCounterClockwise,
        title: "Audit Logs",
        body: "Review database creation, edit, and deletion records.",
        count: actionLogs.length,
      },
    );
  }

  return (
    <div className="px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 lg:py-10 max-w-6xl w-full mx-auto">
      <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold">Dashboard</h1>
      <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-muted-foreground max-w-2xl">
        Welcome to the admin console. Your changes are live and synced securely to Supabase.
      </p>

      <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Award Names" value={awardNames.length} />
        <Stat label="Awards" value={awards.length} />
        <Stat label="Stars" value={stars.length} />
        {isAuthorized ? (
          <Stat label="Audit Logs" value={actionLogs.length} />
        ) : (
          <Stat label="Pending Papers" value={pending.length} />
        )}
      </div>

      <div className="mt-10 grid sm:grid-cols-2 gap-5">
        {tiles.map((t) => (
          <Link
            key={t.to}
            to={t.to}
            className="group p-6 rounded-xl border border-border bg-card hover:border-accent transition-colors flex items-start gap-4"
          >
            <span className="grid h-11 w-11 place-items-center rounded-md bg-secondary text-foreground shrink-0">
              <t.icon className="h-5 w-5" />
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-2xl">{t.title}</h3>
                <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">
                  {t.count}
                </span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">{t.body}</p>
              <span className="mt-3 inline-flex items-center gap-1.5 text-sm text-primary group-hover:gap-2.5 transition-all">
                Manage <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
