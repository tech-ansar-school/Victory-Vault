import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Trophy, MagnifyingGlass, SquaresFour, Rows, Tag, X } from "@phosphor-icons/react";
import { useStore, DIVISIONS, type Division, useIsLoading } from "@/lib/store";
import { CardSkeletonGrid } from "@/components/ui/skeleton";
import { SmartImage } from "@/components/ui/smart-image";
import { Button } from "@/components/ui/button";
import { usePagination } from "@/hooks/use-pagination";
import { PaginationControls } from "@/components/ui/pagination-controls";

export const Route = createFileRoute("/awards")({
  component: AwardsPage,
  head: () => ({
    meta: [
      { title: "Awards Showcase — Victory" },
      { name: "description", content: "Student awards, prize honors, and achievements." },
    ],
  }),
});

function getPrizeGrade(prize: string) {
  const p = prize.toLowerCase();
  if (p.includes("1st") || p.includes("gold") || p.includes("champion") || p.includes("winner"))
    return "gold";
  if (p.includes("2nd") || p.includes("silver") || p.includes("runner")) return "silver";
  if (p.includes("3rd") || p.includes("bronze")) return "bronze";
  return "special";
}

function getPrizeBadgeStyle(grade: string) {
  switch (grade) {
    case "gold":
      return "bg-primary text-primary-foreground font-bold shadow-xs";
    case "silver":
      return "bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100 font-bold shadow-xs";
    case "bronze":
      return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 font-semibold border border-border";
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

  // Pre-index award counts and award names for O(1) lookups
  const awardCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (let i = 0; i < awards.length; i++) {
      const id = awards[i].awardNameId;
      map.set(id, (map.get(id) || 0) + 1);
    }
    return map;
  }, [awards]);

  const awardNameMap = useMemo(() => {
    const map = new Map<string, (typeof awardNames)[0]>();
    for (let i = 0; i < awardNames.length; i++) {
      map.set(awardNames[i].id, awardNames[i]);
    }
    return map;
  }, [awardNames]);

  // Sort award tabs by recency in O(N) instead of O(N * M * log M)
  const sortedAwardNames = useMemo(() => {
    const latestDate = new Map<string, number>();
    for (let i = 0; i < awards.length; i++) {
      const a = awards[i];
      const ts = new Date(a.date).getTime();
      const current = latestDate.get(a.awardNameId) || 0;
      if (ts > current) latestDate.set(a.awardNameId, ts);
    }

    return [...awardNames].sort((a, b) => {
      const countA = awardCounts.get(a.id) || 0;
      const countB = awardCounts.get(b.id) || 0;
      if (countA > 0 && countB === 0) return -1;
      if (countB > 0 && countA === 0) return 1;
      const dateA = latestDate.get(a.id) || 0;
      const dateB = latestDate.get(b.id) || 0;
      if (dateA !== dateB) return dateB - dateA;
      return a.name.localeCompare(b.name);
    });
  }, [awardNames, awards, awardCounts]);

  // High-performance filter with early returns for 1,000+ items
  const filteredAwards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return awards
      .filter((w) => {
        if (awardNameId !== "All" && w.awardNameId !== awardNameId) return false;
        if (division !== "All" && w.division !== division) return false;
        if (subcategoryFilter !== "All" && w.subcategory !== subcategoryFilter) return false;

        if (prizeTier !== "All") {
          const grade = getPrizeGrade(w.prize);
          if (prizeTier !== grade) return false;
        }

        if (!q) return true;
        return (
          w.recipientName.toLowerCase().includes(q) ||
          w.prize.toLowerCase().includes(q) ||
          w.division.toLowerCase().includes(q) ||
          (w.subcategory && w.subcategory.toLowerCase().includes(q)) ||
          (w.sectionLabel && w.sectionLabel.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [awards, awardNameId, division, subcategoryFilter, prizeTier, searchQuery]);

  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedAwards,
    setCurrentPage,
    resetPage,
  } = usePagination({
    items: filteredAwards,
    initialPageSize: 16,
  });

  function resetFilters() {
    setAwardNameId("All");
    setDivision("All");
    setSubcategoryFilter("All");
    setPrizeTier("All");
    setSearchQuery("");
    resetPage();
  }

  const handleAwardNameChange = (id: string) => {
    setAwardNameId(id);
    setSubcategoryFilter("All");
    resetPage();
  };

  const handleSubcategoryChange = (sub: string) => {
    setSubcategoryFilter(sub);
    resetPage();
  };

  const handleDivisionChange = (div: Division | "All") => {
    setDivision(div);
    resetPage();
  };

  const handlePrizeTierChange = (tier: string) => {
    setPrizeTier(tier);
    resetPage();
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    resetPage();
  };

  const activeFiltersCount =
    (awardNameId !== "All" ? 1 : 0) +
    (division !== "All" ? 1 : 0) +
    (subcategoryFilter !== "All" ? 1 : 0) +
    (prizeTier !== "All" ? 1 : 0) +
    (searchQuery ? 1 : 0);

  return (
    <div className="min-h-screen bg-background pb-6">
      {/* Hero Header */}
      <section className="border-b border-border/60 bg-card/60 pt-8 pb-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-3xl">
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-foreground tracking-tight leading-[1.1]">
              Student Awards & Honors
            </h1>
            <p className="mt-1.5 text-xs sm:text-base text-muted-foreground leading-relaxed">
              Browse award honors, category competitions, and student achievements across every
              division.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-4 sm:pt-6">
        {/* Interactive Filter Toolbar */}
        <div className="space-y-4 mb-6">
          {/* Program Category Tabs */}
          <div
            className="flex items-center gap-2 overflow-x-auto pb-1 snap-x snap-mandatory"
            style={{ scrollbarWidth: "none" }}
          >
            <button
              onClick={() => handleAwardNameChange("All")}
              className={`shrink-0 snap-start px-4 sm:px-5 py-2 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold transition-all border ${
                awardNameId === "All"
                  ? "bg-primary text-primary-foreground border-primary shadow-md scale-105"
                  : "bg-card border-border/70 text-muted-foreground hover:text-foreground hover:bg-secondary/60"
              }`}
            >
              All Awards ({awards.length})
            </button>
            {sortedAwardNames.map((awn) => {
              const count = awardCounts.get(awn.id) || 0;
              return (
                <button
                  key={awn.id}
                  onClick={() => handleAwardNameChange(awn.id)}
                  className={`shrink-0 snap-start px-4 sm:px-5 py-2 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold transition-all border ${
                    awardNameId === awn.id
                      ? "bg-primary text-primary-foreground border-primary shadow-md scale-105"
                      : "bg-card border-border/70 text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                  }`}
                >
                  {awn.name} ({count})
                </button>
              );
            })}
          </div>

          {/* Subcategory Pills Bar (if applicable) */}
          {hasSubcategories && (
            <div
              className="flex items-center gap-2 overflow-x-auto pb-1 pl-1"
              style={{ scrollbarWidth: "none" }}
            >
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground shrink-0 mr-1 flex items-center gap-1">
                <Tag className="h-3 w-3" /> Sub-Category:
              </span>
              <button
                onClick={() => handleSubcategoryChange("All")}
                className={`shrink-0 px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold border transition-colors ${
                  subcategoryFilter === "All"
                    ? "bg-accent text-accent-foreground border-accent"
                    : "bg-card border-border/70 text-muted-foreground hover:bg-secondary"
                }`}
              >
                All {selectedAwardName?.name}
              </button>
              {(selectedAwardName?.subcategories ?? []).map((sub) => (
                <button
                  key={sub}
                  onClick={() => handleSubcategoryChange(sub)}
                  className={`shrink-0 px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold border transition-colors ${
                    subcategoryFilter === sub
                      ? "bg-accent text-accent-foreground border-accent"
                      : "bg-card border-border/70 text-muted-foreground hover:bg-secondary"
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}

          {/* Compact Single-Row Toolbar for Mobile (Search & Division Filter in One Line) */}
          <div className="flex items-center gap-2 p-2.5 sm:p-4 rounded-2xl border border-border/70 bg-card shadow-xs">
            {/* Search Input takes available width */}
            <div className="relative flex-1 min-w-0">
              <MagnifyingGlass className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
              <input
                type="search"
                placeholder="Search students..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full pl-8 pr-2.5 py-1.5 rounded-xl bg-background border border-border/70 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            {/* Division Select */}
            <select
              value={division}
              onChange={(e) => handleDivisionChange(e.target.value as Division | "All")}
              className="px-2 sm:px-3.5 py-1.5 rounded-xl bg-background border border-border/70 text-xs sm:text-sm font-bold shrink-0 focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="All">All Divisions</option>
              {DIVISIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            {/* Prize Tier Select - hidden on mobile for ultra-compact layout */}
            <select
              value={prizeTier}
              onChange={(e) => handlePrizeTierChange(e.target.value)}
              className="hidden md:block px-3.5 py-1.5 rounded-xl bg-background border border-border/70 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50 shrink-0"
            >
              <option value="All">All Tiers</option>
              <option value="gold">🥇 1st Prize / Gold</option>
              <option value="silver">🥈 2nd Prize / Silver</option>
              <option value="bronze">🥉 3rd Prize / Bronze</option>
              <option value="special">⭐ Special Mention</option>
            </select>

            {/* View Mode Toggle */}
            <div className="flex items-center rounded-xl border border-border/70 bg-background p-0.5 shrink-0">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-lg transition-colors ${viewMode === "grid" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
                title="Grid view"
              >
                <SquaresFour className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-1.5 rounded-lg transition-colors ${viewMode === "list" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
                title="List view"
              >
                <Rows className="h-4 w-4" />
              </button>
            </div>

            {activeFiltersCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                className="text-xs text-muted-foreground hover:text-foreground px-2"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* Results Counter */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs sm:text-sm font-semibold text-muted-foreground">
            Showing <span className="text-foreground font-bold">{filteredAwards.length}</span>{" "}
            {filteredAwards.length === 1 ? "award" : "awards"}
          </p>
        </div>

        {/* Gallery Content Area - 2 Columns on Mobile */}
        {loading ? (
          <CardSkeletonGrid count={8} />
        ) : filteredAwards.length > 0 ? (
          <>
            {viewMode === "grid" ? (
              /* Grid View: 2 columns per row on mobile (grid-cols-2) */
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
                {paginatedAwards.map((w) => {
                  const awn = awardNameMap.get(w.awardNameId);
                  const grade = getPrizeGrade(w.prize);
                  const badgeStyle = getPrizeBadgeStyle(grade);
                  const classAndSection = formatClassAndSection(w.division, w.section);

                  return (
                    <article
                      key={w.id}
                      className="group rounded-[14px] border border-primary/25 dark:border-primary/40 bg-card overflow-hidden flex flex-col h-full transition-all duration-300 hover:border-primary hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/10"
                    >
                      {/* Upper Portion: Position & Competition Name (with Category) in a Flex Column */}
                      <div className="px-3 py-2.5 sm:px-3.5 sm:py-3 flex flex-col gap-1.5 border-b border-primary/15 dark:border-primary/30 bg-card shrink-0">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[9px] sm:text-[10px] px-2.5 py-0.5 rounded-full ${badgeStyle} tracking-wide font-extrabold shrink-0`}
                          >
                            {w.prize}
                          </span>
                          {w.sectionLabel ? (
                            <span className="text-[10px] sm:text-[11px] font-bold text-muted-foreground truncate">
                              {w.sectionLabel}
                            </span>
                          ) : null}
                        </div>
                        <h3 className="font-extrabold text-xs sm:text-sm text-foreground line-clamp-1 leading-snug">
                          {awn?.name || "Award"}
                          {w.subcategory ? (
                            <span className="text-muted-foreground font-medium">
                              {" "}
                              — {w.subcategory}
                            </span>
                          ) : null}
                        </h3>
                      </div>

                      {/* Image Container with Floating iOS Glassmorphism Focus Area at Bottom */}
                      <div className="relative aspect-square w-full bg-secondary overflow-hidden shrink-0 mt-auto">
                        <SmartImage
                          src={w.photoUrl}
                          alt={w.recipientName}
                          fallbackName={w.recipientName}
                          fallbackType="card"
                          className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                          loading="lazy"
                        />

                        {/* Floating iOS Glassmorphism Focus Card for Student Name & Info */}
                        <div className="absolute bottom-2 left-2 right-2 sm:bottom-2.5 sm:left-2.5 sm:right-2.5 z-10 p-2 sm:p-2.5 rounded-xl bg-white/85 dark:bg-slate-950/85 backdrop-blur-xl border border-white/70 dark:border-white/15 shadow-md transition-all duration-300 group-hover:bg-white/95 dark:group-hover:bg-slate-950/95 group-hover:shadow-lg">
                          <p className="text-xs sm:text-sm font-extrabold text-foreground truncate group-hover:text-primary transition-colors">
                            {w.recipientName}
                          </p>
                          <p className="text-[10px] sm:text-xs font-semibold text-muted-foreground mt-0.5 truncate">
                            {classAndSection}
                          </p>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              /* List View */
              <div className="bg-card border border-primary/25 dark:border-primary/40 rounded-[14px] overflow-hidden shadow-xs">
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {paginatedAwards.map((w) => {
                    const awn = awardNameMap.get(w.awardNameId);
                    const grade = getPrizeGrade(w.prize);
                    const badgeStyle = getPrizeBadgeStyle(grade);
                    const classAndSection = formatClassAndSection(w.division, w.section);

                    return (
                      <div
                        key={w.id}
                        className="p-3 sm:p-5 flex items-center justify-between gap-3 hover:bg-secondary/40 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-slate-900 shrink-0 border border-primary/30 relative">
                            <SmartImage
                              src={w.photoUrl}
                              alt={w.recipientName}
                              fallbackName={w.recipientName}
                              fallbackType="avatar"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="flex flex-col gap-0.5 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`text-[9px] sm:text-[10px] px-2.5 py-0.5 rounded-full ${badgeStyle} font-extrabold w-fit`}
                              >
                                {w.prize}
                              </span>
                              {w.sectionLabel ? (
                                <span className="text-[10px] font-bold text-muted-foreground">
                                  {w.sectionLabel}
                                </span>
                              ) : null}
                            </div>
                            <p className="font-extrabold text-xs sm:text-sm text-foreground truncate mt-0.5">
                              {awn?.name || "Award"}
                              {w.subcategory ? (
                                <span className="text-muted-foreground font-medium">
                                  {" "}
                                  — {w.subcategory}
                                </span>
                              ) : null}
                            </p>
                            <p className="text-[11px] sm:text-xs text-muted-foreground truncate font-medium">
                              <span className="text-foreground font-bold">{w.recipientName}</span> •{" "}
                              {classAndSection}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pagination Controls */}
            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              itemLabel="awards"
              variant="cards"
            />
          </>
        ) : (
          /* Empty State */
          <div className="text-center py-16 bg-card border border-border rounded-[14px] p-6 max-w-lg mx-auto">
            <Trophy className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <h3 className="font-display text-xl font-bold text-foreground">No awards found</h3>
            <p className="text-xs text-muted-foreground mt-1.5">
              No award winners match your active filter criteria. Try clearing search terms or
              selecting a different category.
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
