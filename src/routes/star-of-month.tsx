import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Sparkle, ArrowRight } from "@phosphor-icons/react";
import { useStore, DIVISIONS, type Division, type Star, useIsLoading } from "@/lib/store";
import { CardSkeletonGrid } from "@/components/ui/skeleton";
import { SmartImage } from "@/components/ui/smart-image";

export const Route = createFileRoute("/star-of-month")({
  component: StarPage,
  head: () => ({
    meta: [
      { title: "Star of the Month — Victory" },
      { name: "description", content: "Monthly Star spotlights for every division." },
    ],
  }),
});

function StarPage() {
  const stars = useStore((s) => s.stars);
  const loading = useIsLoading();
  const [division, setDivision] = useState<Division | "All">("All");

  const grouped = useMemo(() => {
    const filtered = stars.filter((s) => division === "All" || s.division === division);
    return filtered.reduce<Record<string, Star[]>>((acc, s) => {
      (acc[s.month] ??= []).push(s);
      return acc;
    }, {});
  }, [stars, division]);

  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <header className="mb-12 max-w-3xl">
        <h1 className="font-display text-5xl md:text-6xl text-foreground flex items-center gap-3">
          <Sparkle className="h-10 w-10" style={{ color: "var(--gold)" }} />
          Star of the Month
        </h1>
        <p className="mt-5 text-lg text-muted-foreground">Each division crowns its monthly Star — archived for the Hall of Fame.</p>
      </header>

      <div className="mb-10 flex gap-3 p-4 rounded-xl border border-border bg-secondary/40">
        <select value={division} onChange={(e) => setDivision(e.target.value as Division | "All")} className="px-4 py-2.5 rounded-md bg-card border border-border text-sm font-medium">
          <option value="All">All Divisions</option>
          {DIVISIONS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      <div className="space-y-14">
        {loading ? (
          <CardSkeletonGrid count={8} />
        ) : (
          <>
            {Object.entries(grouped).map(([month, list]) => (
              <section key={month}>
                <h2 className="font-display text-3xl text-foreground mb-6 pb-3 border-b border-border">{month}</h2>
                <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {list.map((s) => (
                    <article key={s.id} className="rounded-2xl border border-border bg-card overflow-hidden flex flex-col hover:border-accent transition-all hover:-translate-y-1 hover:shadow-xl h-full">
                      <div className="p-6 flex flex-col grow">
                        <div className="flex items-center gap-2 mb-4">
                          <span className="text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-blue-50 text-blue-600">
                            {s.division}
                          </span>
                        </div>
                        <h3 className="font-display text-2xl font-semibold leading-tight mb-6">
                          Star of the Month: {s.month}
                        </h3>
                        <div className="mt-auto">
                          <p className="text-sm font-medium text-blue-600 mb-1">{s.studentName}</p>
                          <p className="text-xs text-muted-foreground">{s.division} • {s.month}</p>
                        </div>
                      </div>
                      <div className="relative h-48 w-full bg-[#0a192f] overflow-hidden shrink-0">
                        <SmartImage src={s.photoUrl} alt={s.studentName} fallbackName={s.studentName} fallbackType="card" className="absolute inset-0 w-full h-full object-cover object-top" loading="lazy" />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0a192f] via-[#0a192f]/50 to-transparent" />
                        <div className="absolute inset-0 p-5 flex flex-col justify-end">
                          <h4 className="text-white font-medium text-lg leading-snug pr-12 line-clamp-2">
                            {s.studentName}
                          </h4>
                          <p className="text-white/70 text-xs mt-1 line-clamp-1">{s.citation}</p>
                        </div>
                        <div className="absolute bottom-5 right-5 h-8 w-8 rounded-full bg-white flex items-center justify-center shadow-md">
                          <ArrowRight className="h-4 w-4 text-slate-900" />
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
            {Object.keys(grouped).length === 0 && (
              <p className="text-center text-muted-foreground py-16">No stars in this division yet.</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}