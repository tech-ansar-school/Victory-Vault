import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowRight, MagnifyingGlass, Trophy, SquaresFour, Diamond, Tag, Stack } from "@phosphor-icons/react";
import { useStore, DIVISIONS, AWARD_SECTIONS, type Division, PRIZE_POINTS, type Award, type AwardName, useIsLoading } from "@/lib/store";
import { CardSkeletonGrid, Skeleton } from "@/components/ui/skeleton";
import { SmartImage } from "@/components/ui/smart-image";

export const Route = createFileRoute("/awards")({
  component: AwardsPage,
  head: () => ({
    meta: [
      { title: "Awards — Victory" },
      { name: "description", content: "Student awards across every category and division." },
    ],
  }),
});

function AwardsPage() {
  const awardNames = useStore((s) => s.awardNames);
  const awards = useStore((s) => s.awards);
  const stars = useStore((s) => s.stars);
  const students = useStore((s) => s.students);

  const [view, setView] = useState<"gallery" | "leaderboard">("gallery");
  const [division, setDivision] = useState<Division | "All">("All");
  const [awardNameId, setAwardNameId] = useState<string>("All");
  const [subcategoryFilter, setSubcategoryFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const loading = useIsLoading();

  // When an award name is selected, get its details
  const selectedAwardName = useMemo(
    () => awardNames.find((n) => n.id === awardNameId),
    [awardNames, awardNameId],
  );
  const hasSubcategories = (selectedAwardName?.subcategories ?? []).length > 0;
  const hasSections = selectedAwardName?.hasSections ?? false;

  const sortedAwardNames = useMemo(() => {
    const latestDate = new Map<string, number>();
    awards.forEach((a) => {
      const ts = new Date(a.date).getTime();
      const current = latestDate.get(a.awardNameId) || 0;
      if (ts > current) latestDate.set(a.awardNameId, ts);
    });
    return [...awardNames].sort((a, b) => {
      const dateA = latestDate.get(a.id) || 0;
      const dateB = latestDate.get(b.id) || 0;
      if (dateA !== dateB) return dateB - dateA;
      return a.name.localeCompare(b.name);
    });
  }, [awardNames, awards]);

  const filtered = useMemo(
    () =>
      awards
        .filter((w) => {
          const matchesDiv = division === "All" || w.division === division;
          const matchesAwn = awardNameId === "All" || w.awardNameId === awardNameId;
          const matchesSub =
            subcategoryFilter === "All" || w.subcategory === subcategoryFilter;
          const query = searchQuery.toLowerCase();
          const matchesSearch =
            !query ||
            w.recipientName.toLowerCase().includes(query) ||
            (w.citation || "").toLowerCase().includes(query);
          return matchesDiv && matchesAwn && matchesSub && matchesSearch;
        })
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [awards, division, awardNameId, subcategoryFilter, searchQuery],
  );

  // Group filtered results by section label (respecting AWARD_SECTIONS order)
  const groupedBySectionLabel = useMemo(() => {
    if (!hasSections || awardNameId === "All") return null;
    const groups: { label: string; items: typeof filtered }[] = [];
    // First add items that have a recognized section, in order
    AWARD_SECTIONS.forEach((sec) => {
      const items = filtered.filter((w) => w.sectionLabel === sec);
      if (items.length > 0) groups.push({ label: sec, items });
    });
    // Then any items with an unrecognized or empty section label
    const ungrouped = filtered.filter(
      (w) => !w.sectionLabel || !AWARD_SECTIONS.includes(w.sectionLabel as any),
    );
    if (ungrouped.length > 0) groups.push({ label: "Other", items: ungrouped });
    return groups.length > 0 ? groups : null;
  }, [filtered, hasSections, awardNameId]);

  const leaderboard = useMemo(() => {
    const map = new Map<string, { student: any; points: number }>();
    awards.forEach((a) => {
      if (division !== "All" && a.division !== division) return;
      if (a.studentId) {
        const stu = students.find((s) => s.id === a.studentId);
        if (stu) {
          const pts = PRIZE_POINTS[a.prize] || 10;
          const current = map.get(stu.id) || { student: stu, points: 0 };
          current.points += pts;
          map.set(stu.id, current);
        }
      }
    });
    stars.forEach((s) => {
      if (division !== "All" && s.division !== division) return;
      if (s.studentId) {
        const stu = students.find((st) => st.id === s.studentId);
        if (stu) {
          const pts = 50;
          const current = map.get(stu.id) || { student: stu, points: 0 };
          current.points += pts;
          map.set(stu.id, current);
        }
      }
    });
    return Array.from(map.values()).sort((a, b) => b.points - a.points);
  }, [awards, stars, students, division]);

  const top3 = leaderboard.slice(0, 3);
  const runnerUps = leaderboard.slice(3);
  const first = top3[0];
  const second = top3[1];
  const third = top3[2];

  function handleSelectAwardName(id: string) {
    setAwardNameId(id);
    setSubcategoryFilter("All");
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <header className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-3xl">
          <h1 className="font-display text-5xl md:text-6xl text-foreground">Awards</h1>
          <p className="mt-5 text-lg text-muted-foreground">Browse awards by name and division, or check the leaderboard.</p>
        </div>

        <div className="flex bg-secondary/50 p-1 rounded-lg border border-border">
          <button
            onClick={() => setView("gallery")}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${view === "gallery" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
          >
            <SquaresFour className="h-4 w-4" /> Gallery
          </button>
          <button
            onClick={() => setView("leaderboard")}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${view === "leaderboard" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Trophy className="h-4 w-4 text-yellow-500" /> Leaderboard
          </button>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-3 mb-6 p-4 rounded-xl border border-border bg-secondary/40">
        <select value={division} onChange={(e) => setDivision(e.target.value as Division | "All")} className="px-4 py-2.5 rounded-md bg-card border border-border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-accent">
          <option value="All">All Divisions</option>
          {DIVISIONS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>

        {view === "gallery" && (
          <>
            <div className="relative flex-1 min-w-[200px]">
              <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="search"
                placeholder="Search students or citations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 rounded-md bg-card border border-border text-sm font-medium placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>
            <span className="hidden sm:block ml-auto self-center text-sm text-muted-foreground">{filtered.length} {filtered.length === 1 ? "award" : "awards"}</span>
          </>
        )}
      </div>

      {view === "gallery" ? (
        <>
          {/* Award name filter badges */}
          <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-4 mb-4" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
            <button
              onClick={() => handleSelectAwardName("All")}
              className={`shrink-0 snap-start px-6 py-2.5 rounded-full text-sm font-medium transition-colors border ${awardNameId === "All" ? "bg-accent text-accent-foreground border-accent shadow-sm" : "bg-card border-border hover:bg-secondary/80 text-muted-foreground"}`}
            >
              All Awards
            </button>
            {loading
              ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="shrink-0 h-10 w-28 rounded-full" />)
              : sortedAwardNames.map((awn) => (
                  <button
                    key={awn.id}
                    onClick={() => handleSelectAwardName(awn.id)}
                    className={`shrink-0 snap-start px-6 py-2.5 rounded-full text-sm font-medium transition-colors border ${awardNameId === awn.id ? "bg-accent text-accent-foreground border-accent shadow-sm" : "bg-card border-border hover:bg-secondary/80 text-muted-foreground"}`}
                  >
                    {awn.name}
                  </button>
                ))}
          </div>

          {/* Sub-category badge row — appears when a named award with sub-cats is selected */}
          {!loading && hasSubcategories && (
            <div className="flex overflow-x-auto snap-x snap-mandatory gap-2 pb-4 mb-6 pl-1" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground shrink-0 mr-1">
                <Tag className="h-3.5 w-3.5" />
                <span>Sub:</span>
              </div>
              <button
                onClick={() => setSubcategoryFilter("All")}
                className={`shrink-0 snap-start px-4 py-1.5 rounded-full text-xs font-medium transition-colors border ${subcategoryFilter === "All" ? "bg-primary text-primary-foreground border-primary shadow-sm" : "bg-card border-border hover:bg-secondary/80 text-muted-foreground"}`}
              >
                All {selectedAwardName?.name}
              </button>
              {(selectedAwardName?.subcategories ?? []).map((sub) => (
                <button
                  key={sub}
                  onClick={() => setSubcategoryFilter(sub)}
                  className={`shrink-0 snap-start px-4 py-1.5 rounded-full text-xs font-medium transition-colors border ${subcategoryFilter === sub ? "bg-primary text-primary-foreground border-primary shadow-sm" : "bg-card border-border hover:bg-secondary/80 text-muted-foreground"}`}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}

          {/* Gallery grid — skeleton while loading, then flat or grouped by section */}
          {loading ? (
            <CardSkeletonGrid count={8} />
          ) : groupedBySectionLabel ? (
            <div className="space-y-10">
              {groupedBySectionLabel.map(({ label, items }) => (
                <div key={label}>
                  <div className="flex items-center gap-3 mb-5">
                    <Stack className="h-4 w-4 text-muted-foreground" />
                    <h2 className="font-display text-2xl text-foreground">{label}</h2>
                    <div className="flex-1 h-px bg-border" />
                    <span className="text-xs text-muted-foreground">{items.length} {items.length === 1 ? "winner" : "winners"}</span>
                  </div>
                  <AwardGrid awards={items} awardNames={awardNames} />
                </div>
              ))}
            </div>
          ) : (
            <>
              <AwardGrid awards={filtered} awardNames={awardNames} />
              {filtered.length === 0 && (
                <p className="text-center text-muted-foreground py-16">No awards match these filters yet.</p>
              )}
            </>
          )}
        </>
      ) : (
        <div className="grid lg:grid-cols-2 gap-12 mt-16 max-w-6xl mx-auto items-start">
          {/* Left Column: Podium */}
          <div className="flex items-center justify-center pt-10">
            {top3.length > 0 ? (
              <div className="flex items-end justify-center gap-2 md:gap-4 h-80">
                {/* #2 Silver */}
                {second && (
                  <div className="flex flex-col items-center w-28 md:w-40 animate-podium-grow" style={{ animationDelay: "0.2s" }}>
                    <div className="flex flex-col items-center mb-4">
                      <div className="w-16 h-16 rounded-full bg-slate-200 border-4 border-slate-300 flex items-center justify-center text-slate-500 font-display text-2xl mb-2 shadow-lg">
                        {second.student.name.charAt(0)}
                      </div>
                      <p className="font-semibold text-center text-sm md:text-base line-clamp-1">{second.student.name}</p>
                      <div className="flex items-center gap-1 mt-1 bg-white/50 px-2 py-0.5 rounded-full border border-slate-200 shadow-sm">
                        <Diamond className="h-3 w-3 text-cyan-500" />
                        <span className="text-xs font-bold text-slate-700">{second.points}</span>
                      </div>
                    </div>
                    <div className="w-full h-36 bg-gradient-to-b from-slate-300 to-slate-200 rounded-t-2xl shadow-inner flex items-start justify-center pt-4">
                      <span className="font-display text-4xl text-slate-50 opacity-80">#2</span>
                    </div>
                  </div>
                )}

                {/* #1 Gold */}
                {first && (
                  <div className="flex flex-col items-center w-32 md:w-48 animate-podium-grow" style={{ animationDelay: "0s" }}>
                    <div className="flex flex-col items-center mb-4 relative z-10">
                      <div className="absolute -top-6 text-yellow-500">
                        <Trophy className="h-8 w-8 drop-shadow-md" />
                      </div>
                      <div className="w-20 h-20 rounded-full bg-amber-100 border-4 border-yellow-400 flex items-center justify-center text-yellow-600 font-display text-3xl mb-2 shadow-xl">
                        {first.student.name.charAt(0)}
                      </div>
                      <p className="font-bold text-lg text-center line-clamp-1">{first.student.name}</p>
                      <div className="flex items-center gap-1 mt-1 bg-white/50 px-3 py-1 rounded-full border border-yellow-200 shadow-sm">
                        <Diamond className="h-3.5 w-3.5 text-cyan-500" />
                        <span className="text-sm font-bold text-yellow-700">{first.points}</span>
                      </div>
                    </div>
                    <div className="w-full h-52 bg-gradient-to-b from-yellow-400 to-amber-300 rounded-t-2xl shadow-inner flex items-start justify-center pt-4">
                      <span className="font-display text-5xl text-amber-100 opacity-80">#1</span>
                    </div>
                  </div>
                )}

                {/* #3 Bronze */}
                {third && (
                  <div className="flex flex-col items-center w-28 md:w-40 animate-podium-grow" style={{ animationDelay: "0.4s" }}>
                    <div className="flex flex-col items-center mb-4">
                      <div className="w-16 h-16 rounded-full bg-orange-100 border-4 border-orange-300 flex items-center justify-center text-orange-600 font-display text-2xl mb-2 shadow-lg">
                        {third.student.name.charAt(0)}
                      </div>
                      <p className="font-semibold text-center text-sm md:text-base line-clamp-1">{third.student.name}</p>
                      <div className="flex items-center gap-1 mt-1 bg-white/50 px-2 py-0.5 rounded-full border border-orange-200 shadow-sm">
                        <Diamond className="h-3 w-3 text-cyan-500" />
                        <span className="text-xs font-bold text-orange-800">{third.points}</span>
                      </div>
                    </div>
                    <div className="w-full h-28 bg-gradient-to-b from-orange-300 to-orange-200 rounded-t-2xl shadow-inner flex items-start justify-center pt-4">
                      <span className="font-display text-4xl text-orange-50 opacity-80">#3</span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-20 text-muted-foreground">No points awarded yet.</div>
            )}
          </div>

          {/* Right Column: Runner ups */}
          <div className="w-full h-[450px] overflow-y-auto bg-card border border-border rounded-2xl p-2 shadow-sm" style={{ scrollbarWidth: "thin" }}>
            {runnerUps.length > 0 ? (
              runnerUps.map((r, i) => (
                <div key={r.student.id} className="flex items-center gap-4 p-4 hover:bg-secondary/50 rounded-xl transition-colors border-b border-border/50 last:border-0">
                  <div className="w-8 text-center font-display text-xl text-muted-foreground">#{i + 4}</div>
                  <div className="w-10 h-10 rounded-full bg-accent text-accent-foreground flex items-center justify-center font-bold text-sm shrink-0">
                    {r.student.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground truncate">{r.student.name}</p>
                    <p className="text-xs text-muted-foreground">{r.student.division} {r.student.section && `- ${r.student.section}`}</p>
                  </div>
                  <div className="flex items-center gap-1.5 bg-blue-50 px-3 py-1.5 rounded-full">
                    <Diamond className="h-3.5 w-3.5 text-cyan-500" />
                    <span className="text-sm font-bold text-blue-700">{r.points}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex h-full items-center justify-center text-center text-muted-foreground">
                <p>No other participants yet.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Extracted award card grid component
function AwardGrid({
  awards,
  awardNames,
}: {
  awards: Award[];
  awardNames: AwardName[];
}) {
  return (
    <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
      {awards.map((w: any) => {
        const awn = awardNames.find((c: any) => c.id === w.awardNameId);
        return (
          <article key={w.id} className="rounded-2xl border border-border bg-card overflow-hidden flex flex-col hover:border-accent transition-all hover:-translate-y-1 hover:shadow-xl h-full">
            <div className="p-6 flex flex-col grow">
              <div className="flex items-center gap-2 mb-4 flex-wrap">
                {awn && (
                  <span className="text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full" style={{ backgroundColor: awn.color ? `${awn.color}20` : "#eff6ff", color: awn.color || "#2563eb" }}>
                    {w.prize}
                  </span>
                )}
                {w.subcategory && (
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                    {w.subcategory}
                  </span>
                )}
              </div>
              <h3 className="font-display text-2xl font-semibold leading-tight mb-6">
                {awn?.name || "Award"}
              </h3>
              <div className="mt-auto">
                <p className="text-sm font-medium text-blue-600 mb-1">{w.recipientName}</p>
                <p className="text-xs text-muted-foreground">{w.division} • {w.date}</p>
              </div>
            </div>
            <div className="relative h-48 w-full bg-[#0a192f] overflow-hidden shrink-0">
              <SmartImage src={w.photoUrl} alt={w.recipientName} fallbackName={w.recipientName} fallbackType="card" className="absolute inset-0 w-full h-full object-cover object-top" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a192f] via-[#0a192f]/50 to-transparent" />
              <div className="absolute inset-0 p-5 flex flex-col justify-end">
                <h4 className="text-white font-medium text-lg leading-snug pr-12 line-clamp-2">{w.prize}</h4>
                <p className="text-white/70 text-xs mt-1 line-clamp-1">{w.citation}</p>
              </div>
              <div className="absolute bottom-5 right-5 h-8 w-8 rounded-full bg-white flex items-center justify-center shadow-md">
                <ArrowRight className="h-4 w-4 text-slate-900" />
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}