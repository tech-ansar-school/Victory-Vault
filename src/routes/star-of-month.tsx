import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Sparkle, MagnifyingGlass, X } from "@phosphor-icons/react";
import { useStore, DIVISIONS, type Division, useIsLoading } from "@/lib/store";
import { CardSkeletonGrid } from "@/components/ui/skeleton";
import { SmartImage } from "@/components/ui/smart-image";
import { Button } from "@/components/ui/button";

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
    stars.forEach((s) => set.add(s.month));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [stars]);

  const filteredStars = useMemo(() => {
    return stars.filter((s) => {
      const matchesDiv = division === "All" || s.division === division;
      const matchesMonth = selectedMonth === "All" || s.month === selectedMonth;

      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        s.studentName.toLowerCase().includes(q) ||
        s.month.toLowerCase().includes(q) ||
        (s.citation || "").toLowerCase().includes(q) ||
        s.division.toLowerCase().includes(q);

      return matchesDiv && matchesMonth && matchesSearch;
    });
  }, [stars, division, selectedMonth, searchQuery]);

  function resetFilters() {
    setDivision("All");
    setSelectedMonth("All");
    setSearchQuery("");
  }

  const activeFiltersCount = (division !== "All" ? 1 : 0) + (selectedMonth !== "All" ? 1 : 0) + (searchQuery ? 1 : 0);

  return (
    <div className="min-h-screen bg-background pb-6">
      {/* Hero Header */}
      <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-secondary/30 via-background to-background pt-8 pb-6">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[200px] bg-amber-500/10 dark:bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative mx-auto max-w-7xl px-6">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkle className="h-4 w-4" /> Crown Honors
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-foreground tracking-tight leading-[1.1]">
              Star of the Month
            </h1>
            <p className="mt-1.5 text-xs sm:text-base text-muted-foreground leading-relaxed">
              Each division crowns its monthly Star — celebrating student character, achievement, and award citations.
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

          {/* Month Select - hidden on mobile */}
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="hidden md:block px-3.5 py-1.5 rounded-xl bg-background border border-border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50 shrink-0"
          >
            <option value="All">All Months</option>
            {months.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>

          {activeFiltersCount > 0 && (
            <Button variant="ghost" size="sm" onClick={resetFilters} className="text-xs text-muted-foreground hover:text-foreground px-2">
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>

        {/* Results Count */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs sm:text-sm font-semibold text-muted-foreground">
            Showing <span className="text-foreground font-bold">{filteredStars.length}</span> {filteredStars.length === 1 ? "Star spotlight" : "Star spotlights"}
          </p>
        </div>

        {/* Star Cards Grid — 2 Columns on Mobile (grid-cols-2) with 14px radius */}
        {loading ? (
          <CardSkeletonGrid count={8} />
        ) : filteredStars.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
            {filteredStars.map((s) => {
              const classAndSection = formatClassAndSection(s.division, s.section);

              return (
                <article
                  key={s.id}
                  className="group rounded-[14px] border border-border bg-card overflow-hidden flex flex-col hover:border-amber-500/50 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  {/* Compact Card Header */}
                  <div className="p-2.5 sm:p-4 flex flex-col">
                    {/* Star Badge */}
                    <div className="flex items-center gap-1 mb-1.5">
                      <span className="text-[9px] sm:text-[11px] px-2 sm:px-3 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-extrabold shadow-sm flex items-center gap-1 truncate">
                        <Sparkle className="h-3 w-3 shrink-0" /> <span className="truncate">Star — {s.month}</span>
                      </span>
                    </div>

                    {/* Recipient Student & Class Division */}
                    <div className="pt-1.5 sm:pt-2 border-t border-border/40 mt-0.5">
                      <p className="text-xs sm:text-base font-extrabold text-blue-600 dark:text-blue-400 truncate">{s.studentName}</p>
                      <p className="text-[10px] sm:text-xs font-semibold text-muted-foreground mt-0.5 truncate">
                        {classAndSection}
                      </p>
                    </div>
                  </div>

                  {/* Square Image with Citation Overlay */}
                  <div className="relative aspect-square w-full bg-slate-950 overflow-hidden shrink-0">
                    <SmartImage
                      src={s.photoUrl}
                      alt={s.studentName}
                      fallbackName={s.studentName}
                      fallbackType="card"
                      className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />

                    {/* Award Speech Citation Overlay */}
                    <div className="absolute inset-0 p-2.5 sm:p-4 flex flex-col justify-end">
                      <p className="text-amber-400 font-extrabold text-[9px] sm:text-xs uppercase tracking-wider mb-0.5 flex items-center gap-1">
                        <Sparkle className="h-3 w-3 shrink-0" /> Star Honor
                      </p>
                      <p className="text-white text-[10px] sm:text-xs font-medium leading-tight sm:leading-relaxed line-clamp-2 sm:line-clamp-4 italic">
                        "{s.citation}"
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16 bg-card border border-border rounded-[14px] p-6 max-w-lg mx-auto">
            <Sparkle className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <h3 className="font-display text-xl font-bold text-foreground">No stars found</h3>
            <p className="text-xs text-muted-foreground mt-1.5">No student stars match your current filter settings.</p>
            <Button onClick={resetFilters} className="mt-4 rounded-xl font-bold">
              Reset Filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}