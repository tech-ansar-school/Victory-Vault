import { createFileRoute, Link } from "@tanstack/react-router";
import { Trophy, Sparkle, BookOpen, ArrowRight } from "@phosphor-icons/react";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "Victory — Celebrate every win" },
      { name: "description", content: "Awards, Star of the Month and faculty research — pick where to go." },
    ],
  }),
});

const tiles = [
  { to: "/awards" as const, icon: Trophy, eyebrow: "", title: "Awards", body: "Browse winners by category and division." },
  { to: "/star-of-month" as const, icon: Sparkle, eyebrow: "", title: "Star of the Month", body: "Monthly spotlights for every division — Pre-KG to Class XII." },
  { to: "/research" as const, icon: BookOpen, eyebrow: "", title: "Research", body: "Approved faculty publications, filterable by subject." },
];

function Index() {
  return (
    <div>
      <section className="relative overflow-hidden" style={{ background: "var(--gradient-hero)" }}>
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(circle at 20% 20%, var(--gold) 0, transparent 40%), radial-gradient(circle at 80% 80%, var(--gold) 0, transparent 35%)" }} />
        <div className="relative mx-auto max-w-5xl px-6 pt-24 pb-24 text-center">
          <p className="text-sm tracking-[0.3em] uppercase mb-6" style={{ color: "var(--gold)" }}>Victory Portal</p>
          <h1 className="font-display text-5xl md:text-7xl text-primary-foreground leading-[1.05]">
            Every win, recognised.<br />
            <span style={{ color: "var(--gold)" }}>Every voice, published.</span>
          </h1>
          <p className="mt-8 max-w-xl mx-auto text-lg text-primary-foreground/80">Choose where you want to go.</p>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-6xl px-6 -mt-12 pb-24">
        <div className="grid md:grid-cols-3 gap-6">
          {tiles.map((t) => (
            <Link
              key={t.to}
              to={t.to}
              className="group p-8 rounded-2xl border border-border bg-card hover:border-accent transition-all hover:-translate-y-1"
              style={{ boxShadow: "var(--shadow-prestige)" }}
            >
              <t.icon className="h-8 w-8 mb-6" style={{ color: "var(--gold-deep)" }} />
              <p className="text-xs uppercase tracking-[0.25em]" style={{ color: "var(--gold-deep)" }}>{t.eyebrow}</p>
              <h2 className="font-display text-3xl text-foreground mt-2">{t.title}</h2>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{t.body}</p>
              <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary group-hover:gap-2.5 transition-all">
                Open <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}