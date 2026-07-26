import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Trophy,
  MagnifyingGlass,
  SquaresFour,
  Rows,
  Tag,
  X,
  Printer,
  Certificate,
  ArrowRight,
} from "@phosphor-icons/react";
import {
  useStore,
  DIVISIONS,
  AWARD_SECTIONS,
  type Division,
  type Award as AwardType,
  type AwardName,
  useIsLoading,
} from "@/lib/store";
import { CardSkeletonGrid, Skeleton } from "@/components/ui/skeleton";
import { SmartImage } from "@/components/ui/smart-image";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/awards")({
  component: RedesignedAwardsPage,
  head: () => ({
    meta: [
      { title: "Awards Showcase & Hall of Fame — Victory" },
      { name: "description", content: "Interactive showcase of student honors, competition prizes, and citations." },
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

function RedesignedAwardsPage() {
  const awardNames = useStore((s) => s.awardNames);
  const awards = useStore((s) => s.awards);
  const loading = useIsLoading();

  const [awardNameId, setAwardNameId] = useState<string>("All");
  const [division, setDivision] = useState<Division | "All">("All");
  const [subcategoryFilter, setSubcategoryFilter] = useState<string>("All");
  const [prizeTier, setPrizeTier] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedAwardForModal, setSelectedAwardForModal] = useState<AwardType | null>(null);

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
          w.division.toLowerCase().includes(q);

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
    <div className="min-h-screen bg-background pb-24">
      {/* Hero Header */}
      <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-secondary/30 via-background to-background pt-16 pb-12">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-amber-500/10 dark:bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative mx-auto max-w-7xl px-6">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-bold uppercase tracking-wider mb-4">
              <Trophy className="h-4 w-4" /> Victory Hall of Fame
            </div>
            <h1 className="font-display text-4xl sm:text-6xl font-extrabold text-foreground tracking-tight leading-[1.1]">
              Honors, Distinction & Excellence
            </h1>
            <p className="mt-4 text-base sm:text-xl text-muted-foreground leading-relaxed">
              Explore competition winners, academic citations, and achievement awards across every division.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-6 pt-10">

        {/* Interactive Filter Toolbar */}
        <div className="space-y-6 mb-10">
          {/* Program Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 snap-x snap-mandatory" style={{ scrollbarWidth: "none" }}>
            <button
              onClick={() => {
                setAwardNameId("All");
                setSubcategoryFilter("All");
              }}
              className={`shrink-0 snap-start px-5 py-2.5 rounded-2xl text-sm font-bold transition-all border ${
                awardNameId === "All"
                  ? "bg-primary text-primary-foreground border-primary shadow-md scale-105"
                  : "bg-card border-border text-muted-foreground hover:text-foreground hover:bg-secondary/60"
              }`}
            >
              All Programs ({awards.length})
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
                  className={`shrink-0 snap-start px-5 py-2.5 rounded-2xl text-sm font-bold transition-all border ${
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
            <div className="flex items-center gap-2 overflow-x-auto pb-2 pl-1" style={{ scrollbarWidth: "none" }}>
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground shrink-0 mr-1 flex items-center gap-1">
                <Tag className="h-3.5 w-3.5" /> Sub-Category:
              </span>
              <button
                onClick={() => setSubcategoryFilter("All")}
                className={`shrink-0 px-3.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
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
                  className={`shrink-0 px-3.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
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

          {/* Secondary Controls: Search, Division, Tier, View Mode */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl border border-border bg-card shadow-sm">
            <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
              {/* Search */}
              <div className="relative flex-1 min-w-[200px]">
                <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="search"
                  placeholder="Search winner name, citation..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              {/* Division Select */}
              <select
                value={division}
                onChange={(e) => setDivision(e.target.value as Division | "All")}
                className="px-3.5 py-2 rounded-xl bg-background border border-border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50"
              >
                <option value="All">All Divisions</option>
                {DIVISIONS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>

              {/* Prize Grade Select */}
              <select
                value={prizeTier}
                onChange={(e) => setPrizeTier(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-background border border-border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50"
              >
                <option value="All">All Prize Tiers</option>
                <option value="gold">🥇 1st Prize / Gold</option>
                <option value="silver">🥈 2nd Prize / Silver</option>
                <option value="bronze">🥉 3rd Prize / Bronze</option>
                <option value="special">⭐ Special Mentions</option>
              </select>

              {activeFiltersCount > 0 && (
                <Button variant="ghost" size="sm" onClick={resetFilters} className="text-xs text-muted-foreground hover:text-foreground">
                  <X className="h-3.5 w-3.5 mr-1" /> Reset
                </Button>
              )}
            </div>

            {/* View Mode Switcher */}
            <div className="flex items-center gap-1 bg-secondary/50 p-1 rounded-xl border border-border">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-2 rounded-lg text-sm font-medium transition-all ${
                  viewMode === "grid" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`}
                title="Grid view"
              >
                <SquaresFour className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-2 rounded-lg text-sm font-medium transition-all ${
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
        <div className="flex items-center justify-between mb-6">
          <p className="text-sm font-semibold text-muted-foreground">
            Showing <span className="text-foreground font-bold">{filteredAwards.length}</span> {filteredAwards.length === 1 ? "honor" : "honors"}
          </p>
        </div>

        {/* Gallery / Content Area */}
        {loading ? (
          <CardSkeletonGrid count={8} />
        ) : filteredAwards.length > 0 ? (
          viewMode === "grid" ? (
            /* Grid View */
            <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {filteredAwards.map((w) => {
                const awn = awardNames.find((c) => c.id === w.awardNameId);
                const grade = getPrizeGrade(w.prize);
                const badgeStyle = getPrizeBadgeStyle(grade);

                return (
                  <article
                    key={w.id}
                    onClick={() => setSelectedAwardForModal(w)}
                    className="group rounded-3xl border border-border bg-card overflow-hidden flex flex-col hover:border-amber-500/50 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl cursor-pointer relative"
                  >
                    {/* Media Header */}
                    <div className="relative h-52 w-full bg-slate-950 overflow-hidden shrink-0">
                      <SmartImage
                        src={w.photoUrl}
                        alt={w.recipientName}
                        fallbackName={w.recipientName}
                        fallbackType="card"
                        className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

                      {/* Prize Ribbon Tag */}
                      <div className="absolute top-3 left-3 z-10">
                        <span className={`text-[11px] px-3 py-1 rounded-full ${badgeStyle}`}>
                          {w.prize}
                        </span>
                      </div>

                      {/* Recipient & Program Info overlaid at bottom */}
                      <div className="absolute bottom-3 left-4 right-4 z-10">
                        <p className="text-xs font-bold text-amber-400 uppercase tracking-wider">{awn?.name || "Award"}</p>
                        <h3 className="text-white font-extrabold text-lg leading-tight truncate mt-0.5">{w.recipientName}</h3>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-5 flex flex-col grow justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-2 flex-wrap text-xs text-muted-foreground">
                          <span>{w.division}</span>
                          <span>•</span>
                          <span>{w.date}</span>
                        </div>
                        {w.subcategory && (
                          <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground mb-2">
                            {w.subcategory}
                          </span>
                        )}
                        <p className="text-xs text-muted-foreground line-clamp-2 italic mt-1">
                          "{w.citation}"
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between text-xs font-bold text-primary group-hover:text-amber-500 transition-colors">
                        <span>View Certificate</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            /* List View */
            <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-sm">
              <div className="divide-y divide-border/60">
                {filteredAwards.map((w) => {
                  const awn = awardNames.find((c) => c.id === w.awardNameId);
                  const grade = getPrizeGrade(w.prize);
                  const badgeStyle = getPrizeBadgeStyle(grade);

                  return (
                    <div
                      key={w.id}
                      onClick={() => setSelectedAwardForModal(w)}
                      className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-secondary/40 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-900 shrink-0 border border-border">
                          <SmartImage
                            src={w.photoUrl}
                            alt={w.recipientName}
                            fallbackName={w.recipientName}
                            fallbackType="avatar"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-extrabold text-foreground truncate">{w.recipientName}</p>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full ${badgeStyle}`}>{w.prize}</span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">
                            {awn?.name || "Award"} • {w.division} • {w.date}
                          </p>
                        </div>
                      </div>

                      <Button variant="outline" size="sm" className="shrink-0 text-xs font-bold">
                        <Certificate className="h-3.5 w-3.5 mr-1" /> Certificate
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          )
        ) : (
          /* Empty State */
          <div className="text-center py-20 bg-card border border-border rounded-3xl p-8 max-w-lg mx-auto">
            <Trophy className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-display text-2xl font-bold text-foreground">No awards found</h3>
            <p className="text-sm text-muted-foreground mt-2">
              No award winners match your active filter criteria. Try clearing search terms or selecting a different program.
            </p>
            <Button onClick={resetFilters} className="mt-6 rounded-xl font-bold">
              Reset Filters
            </Button>
          </div>
        )}
      </div>

      {/* Certificate Preview Modal */}
      {selectedAwardForModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-2xl bg-gradient-to-b from-card to-background border-2 border-amber-500/40 rounded-3xl shadow-2xl p-6 sm:p-10 overflow-hidden text-center">
            {/* Close Button */}
            <button
              onClick={() => setSelectedAwardForModal(null)}
              className="absolute top-4 right-4 h-9 w-9 rounded-full bg-secondary text-foreground flex items-center justify-center hover:bg-secondary/80 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Certificate Watermark / Header */}
            <div className="inline-flex items-center gap-2 text-amber-500 font-extrabold text-xs uppercase tracking-widest mb-4">
              <Certificate className="h-5 w-5" /> Official Certificate of Achievement
            </div>

            <p className="font-display text-xs uppercase tracking-[0.3em] text-muted-foreground mb-6">Ansar Victory Vault</p>

            <h2 className="text-xs uppercase tracking-widest text-muted-foreground">This honor is presented to</h2>

            <div className="my-4">
              <div className="w-24 h-24 mx-auto rounded-full overflow-hidden border-4 border-amber-400 shadow-xl bg-slate-900 mb-3">
                <SmartImage
                  src={selectedAwardForModal.photoUrl}
                  alt={selectedAwardForModal.recipientName}
                  fallbackName={selectedAwardForModal.recipientName}
                  fallbackType="avatar"
                  className="w-full h-full object-cover"
                />
              </div>
              <h3 className="font-display text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
                {selectedAwardForModal.recipientName}
              </h3>
              <p className="text-sm font-semibold text-amber-600 dark:text-amber-400 mt-1">
                {selectedAwardForModal.division} {selectedAwardForModal.section ? `• Section ${selectedAwardForModal.section}` : ""}
              </p>
            </div>

            <div className="my-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">For achieving</p>
              <p className="font-display text-2xl font-extrabold text-foreground mt-1">
                {selectedAwardForModal.prize}
              </p>
              <p className="text-sm font-bold text-muted-foreground mt-0.5">
                {awardNames.find((n) => n.id === selectedAwardForModal.awardNameId)?.name || "Award"}
                {selectedAwardForModal.subcategory ? ` (${selectedAwardForModal.subcategory})` : ""}
              </p>
            </div>

            <div className="max-w-md mx-auto my-6 text-sm text-foreground/80 italic border-l-2 border-amber-400 pl-4 text-left">
              "{selectedAwardForModal.citation}"
            </div>

            <p className="text-xs text-muted-foreground mb-8">
              Awarded on {selectedAwardForModal.date}
            </p>

            <div className="flex justify-center gap-3">
              <Button
                onClick={() => window.print()}
                variant="outline"
                className="rounded-xl font-bold"
              >
                <Printer className="h-4 w-4 mr-2" /> Print Certificate
              </Button>
              <Button
                onClick={() => setSelectedAwardForModal(null)}
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl"
              >
                Close Preview
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}