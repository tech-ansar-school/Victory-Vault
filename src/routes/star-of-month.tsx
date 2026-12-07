import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Sparkle, MagnifyingGlass, X } from "@phosphor-icons/react";
import { useStore, DIVISIONS, type Division, useIsLoading } from "@/lib/store";
import { CardSkeletonGrid } from "@/components/ui/skeleton";
import { SmartImage } from "@/components/ui/smart-image";
import { Button } from "@/components/ui/button";
import { usePagination } from "@/hooks/use-pagination";
import { PaginationControls } from "@/components/ui/pagination-controls";

export const Route = createFileRoute("/star-of-month")({
  component: StarOfMonthPage,
  head: () => ({
    meta: [
      { title: "Star of the Month — Victory" },
      { name: "description", content: "Monthly division spotlights and student achievements." },
    ],
  }),
});

function formatClassAndSection(division: string, section?: string): string {
  if (!section || !section.trim()) return division;
  return `${division} ${section.trim()}`;
}

function StarOfMonthPage() {
  const stars = useStore((s) => s.stars);
  const loading = useIsLoading();

  const [division, setDivision] = useState<Division | "All">("All");
  const [selectedMonth, setSelectedMonth] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");

  const months = useMemo(() => {
    const set = new Set<string>();
    for (let i = 0; i < stars.length; i++) {
      if (stars[i].month) set.add(stars[i].month);
    }
    return Array.from(set).sort((a, b) => {
      const timeA = new Date(Date.parse(`${a} 1`)).getTime() || 0;
      const timeB = new Date(Date.parse(`${b} 1`)).getTime() || 0;
      return timeB - timeA;
    });
  }, [stars]);

  const filteredStars = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stars.filter((s) => {
      if (division !== "All" && s.division !== division) return false;
      if (selectedMonth !== "All" && s.month !== selectedMonth) return false;
      if (!q) return true;
      return (
        s.studentName.toLowerCase().includes(q) ||
        s.month.toLowerCase().includes(q) ||
        s.division.toLowerCase().includes(q)
      );
    });
  }, [stars, division, selectedMonth, searchQuery]);

  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedStars,
    setCurrentPage,
    resetPage,
  } = usePagination({
    items: filteredStars,
    initialPageSize: 12,
  });

  function resetFilters() {
    setDivision("All");
    setSelectedMonth("All");
    setSearchQuery("");
    resetPage();
  }

  const handleDivisionChange = (div: Division | "All") => {
    setDivision(div);
    resetPage();
  };

  const handleMonthChange = (m: string) => {
    setSelectedMonth(m);
    resetPage();
  };

  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    resetPage();
  };

  const activeFiltersCount =
    (division !== "All" ? 1 : 0) + (selectedMonth !== "All" ? 1 : 0) + (searchQuery ? 1 : 0);

  return (
    <div className="min-h-screen bg-background pb-6">
      {/* Hero Header */}
      <section className="border-b border-border/60 bg-card/60 pt-8 pb-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkle className="h-4 w-4" /> Crown Honors
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-foreground tracking-tight leading-[1.1]">
              Star of the Month
            </h1>
            <p className="mt-1.5 text-xs sm:text-base text-muted-foreground leading-relaxed">
              Each division crowns its monthly Star — celebrating student character and achievement.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-4 sm:pt-6">
        {/* Compact Single-Row Toolbar for Mobile (Search & Division Filter in One Line) */}
        <div className="flex items-center gap-2 p-2.5 sm:p-4 rounded-2xl border border-border bg-card shadow-sm mb-6">
          {/* Search Input takes available width */}
          <div className="relative flex-1 min-w-0">
            <MagnifyingGlass className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
            <input
              type="search"
              placeholder="Search student or speech..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full pl-8 pr-2.5 py-1.5 rounded-xl bg-background border border-border text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          {/* Division Select */}
          <select
            value={division}
            onChange={(e) => handleDivisionChange(e.target.value as Division | "All")}
            className="px-2 sm:px-3.5 py-1.5 rounded-xl bg-background border border-border text-xs sm:text-sm font-bold shrink-0 focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            <option value="All">All Divisions</option>
            {DIVISIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          {/* Month Select - hidden on mobile */}
          <select
            value={selectedMonth}
            onChange={(e) => handleMonthChange(e.target.value)}
            className="hidden md:block px-3.5 py-1.5 rounded-xl bg-background border border-border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50 shrink-0"
          >
            <option value="All">All Months</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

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

        {/* Results Count */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs sm:text-sm font-semibold text-muted-foreground">
            Showing <span className="text-foreground font-bold">{filteredStars.length}</span>{" "}
            {filteredStars.length === 1 ? "Star spotlight" : "Star spotlights"}
          </p>
        </div>

        {/* Star Cards Grid — 2 Columns on Mobile (grid-cols-2) with 14px radius */}
        {loading ? (
          <CardSkeletonGrid count={8} />
        ) : filteredStars.length > 0 ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
              {paginatedStars.map((s) => {
                const classAndSection = formatClassAndSection(s.division, s.section);

                return (
                  <article
                    key={s.id}
                    className="group rounded-[14px] border border-primary/25 dark:border-primary/40 bg-card overflow-hidden flex flex-col h-full transition-all duration-300 hover:border-primary hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/10"
                  >
                    {/* Upper Portion: Star of the Month Badge & Month */}
                    <div className="px-3 py-2.5 sm:px-3.5 sm:py-3 flex items-center justify-between gap-2 border-b border-primary/15 dark:border-primary/30 bg-card shrink-0">
                      <span className="text-[9px] sm:text-[10px] px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground font-bold shadow-xs flex items-center gap-1 shrink-0">
                        <Sparkle className="h-3 w-3 shrink-0" /> Star of Month
                      </span>
                      <span className="font-bold text-xs sm:text-sm text-foreground truncate">
                        {s.month}
                      </span>
                    </div>

                    {/* Image Container with Floating iOS Glassmorphism Focus Area at Bottom */}
                    <div className="relative aspect-square w-full bg-secondary overflow-hidden shrink-0 mt-auto">
                      <SmartImage
                        src={s.photoUrl}
                        alt={s.studentName}
                        fallbackName={s.studentName}
                        fallbackType="card"
                        className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />

                      {/* Floating iOS Glassmorphism Focus Card for Student Name & Class */}
                      <div className="absolute bottom-2 left-2 right-2 sm:bottom-2.5 sm:left-2.5 sm:right-2.5 z-10 p-2 sm:p-2.5 rounded-xl bg-white/85 dark:bg-slate-950/85 backdrop-blur-xl border border-white/70 dark:border-white/15 shadow-md transition-all duration-300 group-hover:bg-white/95 dark:group-hover:bg-slate-950/95 group-hover:shadow-lg">
                        <p className="text-xs sm:text-sm font-extrabold text-foreground truncate group-hover:text-primary transition-colors">
                          {s.studentName}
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

            {/* Pagination Controls */}
            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              itemLabel="spotlights"
              variant="cards"
            />
          </>
        ) : (
          <div className="text-center py-16 bg-card border border-border rounded-[14px] p-6 max-w-lg mx-auto">
            <Sparkle className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <h3 className="font-display text-xl font-bold text-foreground">No stars found</h3>
            <p className="text-xs text-muted-foreground mt-1.5">
              No student stars match your current filter settings.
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
