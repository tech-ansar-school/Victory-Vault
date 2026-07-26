import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Trophy,
  MagnifyingGlass,
  SquaresFour,
  Rows,
  Tag,
  X,
} from "@phosphor-icons/react";
import {
  useStore,
  DIVISIONS,
  type Division,
  useIsLoading,
} from "@/lib/store";
import { CardSkeletonGrid } from "@/components/ui/skeleton";
import { SmartImage } from "@/components/ui/smart-image";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/awards")({
  component: AwardsPage,
  head: () => ({
    meta: [
      { title: "Awards Showcase — Victory" },
      { name: "description", content: "Student awards, prize honors, and citations." },
    ],
  }),
});

function getPrizeGrade(prize: string) {
  const p = prize.toLowerCase();
  if (p.includes("1st") || p.includes("gold") || p.includes("champion") || p.includes("winner")) return "gold";
  if (p.includes("2nd") || p.includes("silver") || p.includes("runner")) return "silver";
  if (p.includes("3rd") || p.includes("bronze")) return "bronze";
  return "special";
}

function getPrizeBadgeStyle(grade: string) {
  switch (grade) {
    case "gold":
      return "bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-extrabold shadow-sm";
    case "silver":
      return "bg-gradient-to-r from-slate-300 to-slate-400 text-slate-950 font-extrabold shadow-sm";
    case "bronze":
      return "bg-gradient-to-r from-amber-700 to-amber-800 text-amber-100 font-extrabold shadow-sm";
    default:
      return "bg-secondary text-secondary-foreground font-semibold";
  }
}

function formatClassAndSection(division: string, section?: string): string {
  if (!section || !section.trim()) return division;
  return `${division} ${section.trim()}`;
}

function AwardsPage() {
  const awardNames = useStore((s) => s.awardNames);
  const awards = useStore((s) => s.awards);
  const loading = useIsLoading();

  const [awardNameId, setAwardNameId] = useState<string>("All");
  const [division, setDivision] = useState<Division | "All">("All");
  const [subcategoryFilter, setSubcategoryFilter] = useState<string>("All");
  const [prizeTier, setPrizeTier] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Selected Program Details
  const selectedAwardName = useMemo(
    () => awardNames.find((n) => n.id === awardNameId),
    [awardNames, awardNameId],
  );
  const hasSubcategories = (selectedAwardName?.subcategories ?? []).length > 0;

  // Sorted Award Program List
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

  // Filtered Awards
  const filteredAwards = useMemo(() => {
    return awards
      .filter((w) => {
        const matchesAwn = awardNameId === "All" || w.awardNameId === awardNameId;
        const matchesDiv = division === "All" || w.division === division;
        const matchesSub = subcategoryFilter === "All" || w.subcategory === subcategoryFilter;

        const grade = getPrizeGrade(w.prize);
        const matchesTier =
          prizeTier === "All" ||
          (prizeTier === "gold" && grade === "gold") ||
          (prizeTier === "silver" && grade === "silver") ||
          (prizeTier === "bronze" && grade === "bronze") ||
          (prizeTier === "special" && grade === "special");

        const q = searchQuery.toLowerCase();
        const matchesSearch =
          !q ||
          w.recipientName.toLowerCase().includes(q) ||
          (w.citation || "").toLowerCase().includes(q) ||
          w.prize.toLowerCase().includes(q) ||
          w.division.toLowerCase().includes(q) ||
          (w.subcategory || "").toLowerCase().includes(q) ||
          (w.sectionLabel || "").toLowerCase().includes(q);

        return matchesAwn && matchesDiv && matchesSub && matchesTier && matchesSearch;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [awards, awardNameId, division, subcategoryFilter, prizeTier, searchQuery]);

  function resetFilters() {
    setAwardNameId("All");
    setDivision("All");
    setSubcategoryFilter("All");
    setPrizeTier("All");
    setSearchQuery("");
  }

  const activeFiltersCount =
    (awardNameId !== "All" ? 1 : 0) +
    (division !== "All" ? 1 : 0) +
    (subcategoryFilter !== "All" ? 1 : 0) +
    (prizeTier !== "All" ? 1 : 0) +
    (searchQuery ? 1 : 0);

  return (
    <div className="min-h-screen bg-background pb-6">
      {/* Hero Header */}
      <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-secondary/30 via-background to-background pt-8 pb-6">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[200px] bg-amber-500/10 dark:bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative mx-auto max-w-7xl px-6">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-bold uppercase tracking-wider mb-2">
              <Trophy className="h-4 w-4" /> Victory Vault
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-foreground tracking-tight leading-[1.1]">
              Student Awards & Citations
            </h1>
            <p className="mt-1.5 text-xs sm:text-base text-muted-foreground leading-relaxed">
              Browse award honors, category sub-sections, and recipient citations across every division.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-4 sm:pt-6">
        {/* Interactive Filter Toolbar */}
        <div className="space-y-4 mb-6">
          {/* Program Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 snap-x snap-mandatory" style={{ scrollbarWidth: "none" }}>
            <button
              onClick={() => {
                setAwardNameId("All");
                setSubcategoryFilter("All");
              }}
              className={`shrink-0 snap-start px-4 sm:px-5 py-2 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold transition-all border ${
                awardNameId === "All"
                  ? "bg-primary text-primary-foreground border-primary shadow-md scale-105"
                  : "bg-card border-border text-muted-foreground hover:text-foreground hover:bg-secondary/60"
              }`}
            >
              All Awards ({awards.length})
            </button>
            {sortedAwardNames.map((awn) => {
              const count = awards.filter((a) => a.awardNameId === awn.id).length;
              return (
                <button
                  key={awn.id}
                  onClick={() => {
                    setAwardNameId(awn.id);
                    setSubcategoryFilter("All");
                  }}
                  className={`shrink-0 snap-start px-4 sm:px-5 py-2 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold transition-all border ${
                    awardNameId === awn.id
                      ? "bg-primary text-primary-foreground border-primary shadow-md scale-105"
                      : "bg-card border-border text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                  }`}
                >
                  {awn.name} ({count})
                </button>
              );
            })}
          </div>

          {/* Subcategory Pills Bar (if applicable) */}
          {hasSubcategories && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 pl-1" style={{ scrollbarWidth: "none" }}>
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground shrink-0 mr-1 flex items-center gap-1">
                <Tag className="h-3 w-3" /> Sub-Category:
              </span>
              <button
                onClick={() => setSubcategoryFilter("All")}
                className={`shrink-0 px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold border transition-colors ${
                  subcategoryFilter === "All"
                    ? "bg-accent text-accent-foreground border-accent"
                    : "bg-card border-border text-muted-foreground hover:bg-secondary"
                }`}
              >
                All {selectedAwardName?.name}
              </button>
              {(selectedAwardName?.subcategories ?? []).map((sub) => (
                <button
                  key={sub}
                  onClick={() => setSubcategoryFilter(sub)}
                  className={`shrink-0 px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold border transition-colors ${
                    subcategoryFilter === sub
                      ? "bg-accent text-accent-foreground border-accent"
                      : "bg-card border-border text-muted-foreground hover:bg-secondary"
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}

          {/* Compact Single-Row Toolbar for Mobile (Search & Division Filter in One Line) */}
          <div className="flex items-center gap-2 p-2.5 sm:p-4 rounded-2xl border border-border bg-card shadow-sm">
            {/* Search Input takes available width */}
            <div className="relative flex-1 min-w-0">
              <MagnifyingGlass className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
              <input
                type="search"
                placeholder="Search students..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-2.5 py-1.5 rounded-xl bg-background border border-border text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            {/* Division Select */}
            <select
              value={division}
              onChange={(e) => setDivision(e.target.value as Division | "All")}
              className="px-2 sm:px-3.5 py-1.5 rounded-xl bg-background border border-border text-xs sm:text-sm font-bold shrink-0 focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="All">All Divisions</option>
              {DIVISIONS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>

            {/* Prize Tier Select - hidden on mobile for ultra-compact layout */}
            <select
              value={prizeTier}
              onChange={(e) => setPrizeTier(e.target.value)}
              className="hidden md:block px-3.5 py-1.5 rounded-xl bg-background border border-border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="All">All Prize Tiers</option>
              <option value="gold">🥇 1st Prize / Gold</option>
              <option value="silver">🥈 2nd Prize / Silver</option>
              <option value="bronze">🥉 3rd Prize / Bronze</option>
              <option value="special">⭐ Special Mentions</option>
            </select>

            {activeFiltersCount > 0 && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="text-xs text-muted-foreground hover:text-foreground px-2">
                <X className="h-3.5 w-3.5" />
              </Button>
            )}

            {/* View Mode Switcher - hidden on mobile */}
            <div className="hidden md:flex items-center gap-1 bg-secondary/50 p-1 rounded-xl border border-border shrink-0">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-lg text-sm font-medium transition-all ${
                  viewMode === "grid" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`}
                title="Grid view"
              >
                <SquaresFour className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-1.5 rounded-lg text-sm font-medium transition-all ${
                  viewMode === "list" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`}
                title="List view"
              >
                <Rows className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Results Counter */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs sm:text-sm font-semibold text-muted-foreground">
            Showing <span className="text-foreground font-bold">{filteredAwards.length}</span> {filteredAwards.length === 1 ? "award" : "awards"}
          </p>
        </div>

        {/* Gallery Content Area - 2 Columns on Mobile */}
        {loading ? (
          <CardSkeletonGrid count={8} />
        ) : filteredAwards.length > 0 ? (
          viewMode === "grid" ? (
            /* Grid View: 2 columns per row on mobile (grid-cols-2) */
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
              {filteredAwards.map((w) => {
                const awn = awardNames.find((c) => c.id === w.awardNameId);
                const grade = getPrizeGrade(w.prize);
                const badgeStyle = getPrizeBadgeStyle(grade);
                const classAndSection = formatClassAndSection(w.division, w.section);

                return (
                  <article
                    key={w.id}
                    className="group rounded-[14px] border border-border bg-card overflow-hidden flex flex-col hover:border-amber-500/50 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    {/* Compact Card Header */}
                    <div className="p-2.5 sm:p-4 flex flex-col">
                      {/* Top Prize Badge */}
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-[9px] sm:text-[11px] px-2 sm:px-3 py-0.5 rounded-full ${badgeStyle}`}>
                          {w.prize}
                        </span>
                      </div>

                      {/* Main Award Category / Name + Subcategory */}
                      <h3 className="font-display text-xs sm:text-xl font-bold leading-tight text-foreground mb-1 line-clamp-2">
                        {awn?.name || "Award"}
                        {w.subcategory ? (
                          <span className="text-muted-foreground font-normal text-[11px] sm:text-base"> — {w.subcategory}</span>
                        ) : null}
                      </h3>

                      {/* Recipient Student, Class Division & Section Label */}
                      <div className="pt-1.5 sm:pt-2 border-t border-border/40 mt-0.5">
                        <p className="text-xs sm:text-sm font-extrabold text-blue-600 dark:text-blue-400 truncate">{w.recipientName}</p>
                        <p className="text-[10px] sm:text-xs font-semibold text-muted-foreground mt-0.5 truncate">
                          {classAndSection}
                          {w.sectionLabel ? <span className="text-foreground/90 font-bold"> • {w.sectionLabel}</span> : null}
                        </p>
                      </div>
                    </div>

                    {/* Square Image Container with Citation Overlay */}
                    <div className="relative aspect-square w-full bg-slate-950 overflow-hidden shrink-0">
                      <SmartImage
                        src={w.photoUrl}
                        alt={w.recipientName}
                        fallbackName={w.recipientName}
                        fallbackType="card"
                        className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />

                      {/* Citation / Description Overlay */}
                      <div className="absolute inset-0 p-2.5 sm:p-4 flex flex-col justify-end">
                        <p className="text-amber-400 font-extrabold text-[10px] sm:text-xs uppercase tracking-wider mb-0.5">
                          {w.prize}
                        </p>
                        <p className="text-white text-[10px] sm:text-xs font-medium leading-tight sm:leading-relaxed line-clamp-2 sm:line-clamp-4 italic">
                          "{w.citation}"
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            /* List View */
            <div className="bg-card border border-border rounded-[14px] overflow-hidden shadow-sm">
              <div className="divide-y divide-border/60">
                {filteredAwards.map((w) => {
                  const awn = awardNames.find((c) => c.id === w.awardNameId);
                  const grade = getPrizeGrade(w.prize);
                  const badgeStyle = getPrizeBadgeStyle(grade);
                  const classAndSection = formatClassAndSection(w.division, w.section);

                  return (
                    <div
                      key={w.id}
                      className="p-3 sm:p-5 flex items-center justify-between gap-3 hover:bg-secondary/40 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl overflow-hidden bg-slate-900 shrink-0 border border-border relative">
                          <SmartImage
                            src={w.photoUrl}
                            alt={w.recipientName}
                            fallbackName={w.recipientName}
                            fallbackType="avatar"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-0.5">
                            <p className="font-extrabold text-foreground text-xs sm:text-base truncate">{w.recipientName}</p>
                            <span className={`text-[9px] sm:text-[10px] px-2 py-0.5 rounded-full ${badgeStyle}`}>{w.prize}</span>
                          </div>
                          <p className="text-[11px] sm:text-xs text-muted-foreground truncate font-medium">
                            <span className="text-foreground font-bold">{awn?.name || "Award"}{w.subcategory ? ` — ${w.subcategory}` : ""}</span> • {classAndSection}{w.sectionLabel ? ` • ${w.sectionLabel}` : ""}
                          </p>
                          <p className="text-[10px] sm:text-xs text-foreground/80 italic mt-0.5 line-clamp-1">
                            "{w.citation}"
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )
        ) : (
          /* Empty State */
          <div className="text-center py-16 bg-card border border-border rounded-[14px] p-6 max-w-lg mx-auto">
            <Trophy className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <h3 className="font-display text-xl font-bold text-foreground">No awards found</h3>
            <p className="text-xs text-muted-foreground mt-1.5">
              No award winners match your active filter criteria. Try clearing search terms or selecting a different category.
            </p>
            <Button onClick={resetFilters} className="mt-4 rounded-xl font-bold">
              Reset Filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}