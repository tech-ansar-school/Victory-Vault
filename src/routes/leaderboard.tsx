import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Trophy,
  Medal,
  Crown,
  Diamond,
  Sparkle,
  MagnifyingGlass,
  Funnel,
  Question,
  X,
} from "@phosphor-icons/react";
import { useStore, DIVISIONS, type Division, PRIZE_POINTS, useIsLoading } from "@/lib/store";
import { CardSkeletonGrid } from "@/components/ui/skeleton";
import { SmartImage } from "@/components/ui/smart-image";
import { Button } from "@/components/ui/button";
import { usePagination } from "@/hooks/use-pagination";
import { PaginationControls } from "@/components/ui/pagination-controls";

export const Route = createFileRoute("/leaderboard")({
  component: LeaderboardPage,
  head: () => ({
    meta: [
      { title: "Leaderboard & Hall of Fame — Victory" },
      {
        name: "description",
        content: "Student achievement rankings and points leaderboard across all divisions.",
      },
    ],
  }),
});

function LeaderboardPage() {
  const awards = useStore((s) => s.awards);
  const stars = useStore((s) => s.stars);
  const students = useStore((s) => s.students);
  const loading = useIsLoading();

  const [division, setDivision] = useState<Division | "All">("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [showPointsModal, setShowPointsModal] = useState(false);

  // Calculate raw points and sort descending
  const leaderboard = useMemo(() => {
    const map = new Map<
      string,
      { student: any; points: number; awardsCount: number; starsCount: number; photoUrl?: string }
    >();

    awards.forEach((a) => {
      if (division !== "All" && a.division !== division) return;
      if (a.studentId) {
        const stu = students.find((s) => s.id === a.studentId);
        if (stu) {
          const pts = PRIZE_POINTS[a.prize] || 10;
          const photoUrl = stu.photoUrl || a.photoUrl;
          const current = map.get(stu.id) || {
            student: stu,
            points: 0,
            awardsCount: 0,
            starsCount: 0,
            photoUrl,
          };
          current.points += pts;
          current.awardsCount += 1;
          if (!current.photoUrl && photoUrl) current.photoUrl = photoUrl;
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
          const photoUrl = stu.photoUrl || s.photoUrl;
          const current = map.get(stu.id) || {
            student: stu,
            points: 0,
            awardsCount: 0,
            starsCount: 0,
            photoUrl,
          };
          current.points += pts;
          current.starsCount += 1;
          if (!current.photoUrl && photoUrl) current.photoUrl = photoUrl;
          map.set(stu.id, current);
        }
      }
    });

    const list = Array.from(map.values()).sort((a, b) => b.points - a.points);
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(
      (item) =>
        item.student.name.toLowerCase().includes(q) ||
        item.student.division.toLowerCase().includes(q),
    );
  }, [awards, stars, students, division, searchQuery]);

  // Assign ranks handling tied points (e.g. if 3 students have 20 pts, all 3 get rank #3)
  const leaderboardWithRanks = useMemo(() => {
    let currentRank = 1;
    return leaderboard.map((item, index, arr) => {
      if (index > 0 && item.points < arr[index - 1].points) {
        currentRank += 1;
      }
      return {
        ...item,
        rank: currentRank,
      };
    });
  }, [leaderboard]);

  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedLeaderboard,
    setCurrentPage,
    resetPage,
  } = usePagination({
    items: leaderboardWithRanks,
    initialPageSize: 20,
  });

  const handleDivisionChange = (div: Division | "All") => {
    setDivision(div);
    resetPage();
  };

  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    resetPage();
  };

  // For the graphical podium representation, pick 1 student per top 3 distinct rank tier
  const first = leaderboardWithRanks.find((i) => i.rank === 1) || leaderboardWithRanks[0];
  const second = leaderboardWithRanks.find((i) => i.rank === 2) || leaderboardWithRanks[1];
  const third = leaderboardWithRanks.find((i) => i.rank === 3) || leaderboardWithRanks[2];
  const hasPodium = Boolean(first || second || third);

  return (
    <div className="mx-auto max-w-7xl px-6 pt-6 pb-12">
      {/* Combined Compact Header & Filter Section with Lighter Shadow */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 p-4 sm:p-5 rounded-3xl border border-border/50 bg-card/70 backdrop-blur-md shadow-none">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight flex items-center gap-2">
              <Trophy className="h-6 w-6 text-primary shrink-0" /> Leaderboard
            </h1>
            <button
              onClick={() => setShowPointsModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-transparent hover:bg-primary/10 border border-primary/30 text-primary text-xs font-bold transition-all hover:scale-[1.02]"
            >
              <Question className="h-3.5 w-3.5" /> How Points Work
            </button>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Student achievement rankings and points across all divisions.
          </p>
        </div>

        {/* Integrated Search & Filter Controls */}
        <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
          {/* Division Select */}
          <div className="flex items-center gap-2 shrink-0">
            <Funnel className="h-4 w-4 text-muted-foreground hidden sm:block" />
            <select
              value={division}
              onChange={(e) => handleDivisionChange(e.target.value as Division | "All")}
              className="px-3.5 py-1.5 rounded-xl bg-background border border-border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              <option value="All">All Divisions</option>
              {DIVISIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Search Input */}
          <div className="relative min-w-[180px] sm:min-w-[220px]">
            <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="search"
              placeholder="Search student or class..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-background border border-border text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <CardSkeletonGrid count={6} />
      ) : (
        <div className="space-y-10">
          {/* Podium Section with Clean Solid Colors (No Gradients) */}
          {hasPodium && (
            <div className="relative bg-card border border-border/60 rounded-3xl p-5 sm:p-8 shadow-xs overflow-hidden">
              <h2 className="text-center font-display text-xl font-bold mb-6 text-foreground flex items-center justify-center gap-2">
                <Crown className="h-5 w-5 text-primary" /> Top Achievers
              </h2>

              <div className="flex flex-col sm:flex-row items-end justify-center gap-4 sm:gap-6 pt-4 pb-2 max-w-4xl mx-auto">
                {/* #2 Silver */}
                {second && (
                  <div className="flex flex-col items-center w-full sm:w-1/3 order-2 sm:order-1 animate-fade-in">
                    <div className="flex flex-col items-center mb-3 text-center">
                      <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-slate-300 dark:border-slate-600 mb-1.5 relative bg-slate-900">
                        <SmartImage
                          src={second.student.photoUrl || second.photoUrl}
                          alt={second.student.name}
                          fallbackName={second.student.name}
                          fallbackType="avatar"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <p className="font-bold text-sm sm:text-base line-clamp-1">
                        {second.student.name}
                      </p>
                      <p className="text-xs text-muted-foreground">{second.student.division}</p>
                      <div className="flex items-center gap-1.5 mt-1.5 bg-slate-100 dark:bg-slate-800 px-3 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
                        <Diamond className="h-3.5 w-3.5 text-slate-500" />
                        <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                          {second.points} pts
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-32 bg-slate-200 dark:bg-slate-700 rounded-t-2xl flex items-start justify-center pt-3 border-t border-slate-300 dark:border-slate-600">
                      <div className="flex flex-col items-center">
                        <Medal className="h-6 w-6 text-slate-700 dark:text-slate-200" />
                        <span className="font-display text-2xl font-extrabold text-slate-700 dark:text-slate-200 mt-0.5">
                          2nd
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* #1 Gold - Official Client Primary Navy */}
                {first && (
                  <div className="flex flex-col items-center w-full sm:w-1/3 order-1 sm:order-2 animate-fade-in relative z-10">
                    <div className="flex flex-col items-center mb-3 text-center">
                      <div className="w-20 h-20 rounded-full overflow-hidden border-4 border-primary mb-1.5 ring-2 ring-primary/20 relative bg-slate-900">
                        <SmartImage
                          src={first.student.photoUrl || first.photoUrl}
                          alt={first.student.name}
                          fallbackName={first.student.name}
                          fallbackType="avatar"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <p className="font-extrabold text-base sm:text-lg text-foreground line-clamp-1">
                        {first.student.name}
                      </p>
                      <p className="text-xs text-muted-foreground">{first.student.division}</p>
                      <div className="flex items-center gap-1.5 mt-1.5 bg-primary/10 px-3 py-0.5 rounded-full border border-primary/20">
                        <Sparkle className="h-4 w-4 text-primary" />
                        <span className="text-sm font-extrabold text-primary">
                          {first.points} pts
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-44 bg-primary rounded-t-2xl flex items-start justify-center pt-3 border-t border-primary/80 shadow-md">
                      <div className="flex flex-col items-center">
                        <Crown className="h-8 w-8 text-primary-foreground" />
                        <span className="font-display text-3xl font-extrabold text-primary-foreground mt-0.5">
                          1st
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* #3 Bronze */}
                {third && (
                  <div className="flex flex-col items-center w-full sm:w-1/3 order-3 animate-fade-in">
                    <div className="flex flex-col items-center mb-3 text-center">
                      <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-slate-400 dark:border-slate-500 mb-1.5 relative bg-slate-900">
                        <SmartImage
                          src={third.student.photoUrl || third.photoUrl}
                          alt={third.student.name}
                          fallbackName={third.student.name}
                          fallbackType="avatar"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <p className="font-bold text-sm sm:text-base line-clamp-1">
                        {third.student.name}
                      </p>
                      <p className="text-xs text-muted-foreground">{third.student.division}</p>
                      <div className="flex items-center gap-1.5 mt-1.5 bg-slate-100 dark:bg-slate-800 px-3 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
                        <Diamond className="h-3.5 w-3.5 text-slate-500" />
                        <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                          {third.points} pts
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-24 bg-slate-300 dark:bg-slate-600 rounded-t-2xl flex items-start justify-center pt-3 border-t border-slate-400 dark:border-slate-500">
                      <div className="flex flex-col items-center">
                        <Medal className="h-5 w-5 text-slate-800 dark:text-slate-100" />
                        <span className="font-display text-2xl font-extrabold text-slate-800 dark:text-slate-100 mt-0.5">
                          3rd
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Full Rankings List without Heavy Shadows */}
          <div className="bg-card border border-border/60 rounded-3xl p-6 overflow-hidden">
            <h3 className="font-display text-xl font-bold mb-6 text-foreground">Rankings</h3>

            {paginatedLeaderboard.length > 0 ? (
              <>
                <div className="divide-y divide-border/40">
                  {paginatedLeaderboard.map((item) => (
                    <div
                      key={item.student.id}
                      className="py-4 flex items-center justify-between gap-4 hover:bg-secondary/30 px-4 rounded-xl transition-colors"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span
                          className={`w-8 text-center font-display text-lg font-bold shrink-0 ${item.rank === 1 ? "text-primary font-black" : item.rank <= 3 ? "text-foreground font-bold" : "text-muted-foreground"}`}
                        >
                          #{item.rank}
                        </span>
                        <div className="w-10 h-10 rounded-full overflow-hidden border border-border shrink-0 bg-slate-900 relative">
                          <SmartImage
                            src={item.student.photoUrl || item.photoUrl}
                            alt={item.student.name}
                            fallbackName={item.student.name}
                            fallbackType="avatar"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-foreground truncate">{item.student.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.student.division}{" "}
                            {item.student.section ? `• Sec ${item.student.section}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-6 shrink-0">
                        <div className="hidden sm:flex items-center gap-4 text-xs text-muted-foreground">
                          <span>{item.awardsCount} awards</span>
                          {item.starsCount > 0 && (
                            <span className="text-primary font-semibold">
                              {item.starsCount} Stars
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 bg-primary/10 px-3.5 py-1.5 rounded-full border border-primary/20">
                          <Diamond className="h-3.5 w-3.5 text-primary" />
                          <span className="text-sm font-extrabold text-primary">
                            {item.points} pts
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Pagination Controls */}
                <PaginationControls
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={totalItems}
                  pageSize={pageSize}
                  onPageChange={setCurrentPage}
                  itemLabel="students"
                  variant="cards"
                />
              </>
            ) : (
              <div className="text-center py-16 text-muted-foreground">
                No leaderboard entries found.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Points System Explanation Modal */}
      {showPointsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-lg bg-card border border-border rounded-3xl p-6 sm:p-8 overflow-hidden text-left">
            <button
              onClick={() => setShowPointsModal(false)}
              className="absolute top-4 right-4 h-8 w-8 rounded-full bg-secondary text-foreground flex items-center justify-center hover:bg-secondary/80 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 text-primary font-extrabold text-xs uppercase tracking-wider mb-2">
              <Trophy className="h-4 w-4" /> Victory Point System
            </div>
            <h2 className="font-display text-2xl font-extrabold text-foreground tracking-tight">
              How Award Points Work
            </h2>
            <p className="text-xs text-muted-foreground mt-1 mb-6">
              Points are awarded automatically based on competition prizes and monthly honors to
              calculate student rankings on the Hall of Fame Leaderboard.
            </p>

            <div className="space-y-3 mb-6">
              <div className="flex items-center justify-between p-3 rounded-2xl bg-primary/10 border border-primary/20">
                <div className="flex items-center gap-3">
                  <span className="text-xl">🌟</span>
                  <div>
                    <p className="font-extrabold text-sm text-foreground">Star of the Month</p>
                    <p className="text-xs text-muted-foreground">
                      Crown honor for monthly division spotlight
                    </p>
                  </div>
                </div>
                <span className="font-display font-extrabold text-primary text-base">50 pts</span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-secondary/50 border border-border">
                <div className="flex items-center gap-3">
                  <span className="text-xl">🥇</span>
                  <div>
                    <p className="font-extrabold text-sm text-foreground">1st Prize / Gold Medal</p>
                    <p className="text-xs text-muted-foreground">Top competition winner</p>
                  </div>
                </div>
                <span className="font-display font-extrabold text-primary text-base">100 pts</span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-secondary/50 border border-border">
                <div className="flex items-center gap-3">
                  <span className="text-xl">🥈</span>
                  <div>
                    <p className="font-extrabold text-sm text-foreground">
                      2nd Prize / Silver Medal
                    </p>
                    <p className="text-xs text-muted-foreground">Runner up honor</p>
                  </div>
                </div>
                <span className="font-display font-extrabold text-slate-700 dark:text-slate-300 text-base">
                  75 pts
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-secondary/50 border border-border">
                <div className="flex items-center gap-3">
                  <span className="text-xl">🥉</span>
                  <div>
                    <p className="font-extrabold text-sm text-foreground">
                      3rd Prize / Bronze Medal
                    </p>
                    <p className="text-xs text-muted-foreground">Third place position</p>
                  </div>
                </div>
                <span className="font-display font-extrabold text-slate-600 dark:text-slate-400 text-base">
                  50 pts
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-secondary/50 border border-border">
                <div className="flex items-center gap-3">
                  <span className="text-xl">⭐</span>
                  <div>
                    <p className="font-extrabold text-sm text-foreground">
                      Special / Honourable Mention
                    </p>
                    <p className="text-xs text-muted-foreground">Commendation recognition</p>
                  </div>
                </div>
                <span className="font-display font-extrabold text-primary/80 text-base">
                  25 pts
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-secondary/60 border border-border text-xs text-muted-foreground">
              <p className="font-bold text-foreground mb-0.5">📊 Tied Rankings Rule:</p>
              Students who achieve identical point totals share the exact same rank position on the
              Leaderboard.
            </div>

            <div className="mt-6 flex justify-end">
              <Button onClick={() => setShowPointsModal(false)} className="rounded-xl font-bold">
                Got it
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
