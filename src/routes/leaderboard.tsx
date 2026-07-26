import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Trophy, Medal, Crown, Diamond, Sparkle, MagnifyingGlass, Funnel } from "@phosphor-icons/react";
import { useStore, DIVISIONS, type Division, PRIZE_POINTS, useIsLoading } from "@/lib/store";
import { CardSkeletonGrid } from "@/components/ui/skeleton";

export const Route = createFileRoute("/leaderboard")({
  component: LeaderboardPage,
  head: () => ({
    meta: [
      { title: "Leaderboard & Hall of Fame — Victory" },
      { name: "description", content: "Student achievement rankings and points leaderboard across all divisions." },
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

  const leaderboard = useMemo(() => {
    const map = new Map<string, { student: any; points: number; awardsCount: number; starsCount: number }>();
    
    awards.forEach((a) => {
      if (division !== "All" && a.division !== division) return;
      if (a.studentId) {
        const stu = students.find((s) => s.id === a.studentId);
        if (stu) {
          const pts = PRIZE_POINTS[a.prize] || 10;
          const current = map.get(stu.id) || { student: stu, points: 0, awardsCount: 0, starsCount: 0 };
          current.points += pts;
          current.awardsCount += 1;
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
          const current = map.get(stu.id) || { student: stu, points: 0, awardsCount: 0, starsCount: 0 };
          current.points += pts;
          current.starsCount += 1;
          map.set(stu.id, current);
        }
      }
    });

    const list = Array.from(map.values()).sort((a, b) => b.points - a.points);
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter((item) => item.student.name.toLowerCase().includes(q) || item.student.division.toLowerCase().includes(q));
  }, [awards, stars, students, division, searchQuery]);

  const top3 = leaderboard.slice(0, 3);
  const runnerUps = leaderboard.slice(3);
  const first = top3[0];
  const second = top3[1];
  const third = top3[2];

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      {/* Header */}
      <header className="mb-12 text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-bold uppercase tracking-wider mb-4">
          <Trophy className="h-4 w-4" /> Hall of Fame Leaderboard
        </div>
        <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-extrabold text-foreground tracking-tight">
          Celebrating Excellence
        </h1>
        <p className="mt-4 text-base sm:text-lg text-muted-foreground">
          Points earned through awards, competition prizes, and Star of the Month honors.
        </p>
      </header>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-10 p-4 rounded-2xl border border-border bg-card/60 backdrop-blur-md shadow-sm">
        <div className="flex items-center gap-3">
          <Funnel className="h-4 w-4 text-muted-foreground" />
          <select
            value={division}
            onChange={(e) => setDivision(e.target.value as Division | "All")}
            className="px-3.5 py-2 rounded-xl bg-background border border-border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500/50"
          >
            <option value="All">All Divisions</option>
            {DIVISIONS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        <div className="relative flex-1 max-w-sm">
          <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="search"
            placeholder="Search student or class..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
          />
        </div>
      </div>

      {loading ? (
        <CardSkeletonGrid count={6} />
      ) : (
        <div className="space-y-12">
          {/* Podium Section */}
          {top3.length > 0 && (
            <div className="relative bg-gradient-to-b from-card to-background border border-border rounded-3xl p-6 sm:p-10 shadow-xl overflow-hidden">
              <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
              
              <h2 className="text-center font-display text-2xl font-bold mb-8 text-foreground flex items-center justify-center gap-2">
                <Crown className="h-6 w-6 text-amber-500" /> Top Achievers
              </h2>

              <div className="flex flex-col sm:flex-row items-end justify-center gap-4 sm:gap-6 pt-8 pb-4 max-w-4xl mx-auto">
                {/* #2 Silver */}
                {second && (
                  <div className="flex flex-col items-center w-full sm:w-1/3 order-2 sm:order-1 animate-fade-in">
                    <div className="flex flex-col items-center mb-4 text-center">
                      <div className="w-16 h-16 rounded-full bg-slate-200 dark:bg-slate-800 border-4 border-slate-400 flex items-center justify-center text-slate-700 dark:text-slate-200 font-display text-2xl font-bold mb-2 shadow-lg">
                        {second.student.name.charAt(0)}
                      </div>
                      <p className="font-bold text-sm sm:text-base line-clamp-1">{second.student.name}</p>
                      <p className="text-xs text-muted-foreground">{second.student.division}</p>
                      <div className="flex items-center gap-1.5 mt-2 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full border border-slate-300 dark:border-slate-700 shadow-sm">
                        <Diamond className="h-3.5 w-3.5 text-cyan-500" />
                        <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">{second.points} pts</span>
                      </div>
                    </div>
                    <div className="w-full h-36 bg-gradient-to-b from-slate-300 to-slate-400 dark:from-slate-700 dark:to-slate-800 rounded-t-2xl flex items-start justify-center pt-4 shadow-inner">
                      <div className="flex flex-col items-center">
                        <Medal className="h-7 w-7 text-slate-100" />
                        <span className="font-display text-3xl font-extrabold text-slate-100 mt-1">2nd</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* #1 Gold */}
                {first && (
                  <div className="flex flex-col items-center w-full sm:w-1/3 order-1 sm:order-2 animate-fade-in relative z-10">
                    <div className="flex flex-col items-center mb-4 text-center">
                      <div className="w-20 h-20 rounded-full bg-amber-100 dark:bg-amber-950/60 border-4 border-amber-400 flex items-center justify-center text-amber-700 dark:text-amber-300 font-display text-3xl font-extrabold mb-2 shadow-xl ring-4 ring-amber-400/20">
                        {first.student.name.charAt(0)}
                      </div>
                      <p className="font-extrabold text-base sm:text-lg text-foreground line-clamp-1">{first.student.name}</p>
                      <p className="text-xs text-muted-foreground">{first.student.division}</p>
                      <div className="flex items-center gap-1.5 mt-2 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/30 shadow-sm">
                        <Sparkle className="h-4 w-4 text-amber-500" />
                        <span className="text-sm font-extrabold text-amber-600 dark:text-amber-400">{first.points} pts</span>
                      </div>
                    </div>
                    <div className="w-full h-48 bg-gradient-to-b from-amber-400 to-amber-600 rounded-t-2xl flex items-start justify-center pt-4 shadow-inner">
                      <div className="flex flex-col items-center">
                        <Crown className="h-9 w-9 text-amber-100" />
                        <span className="font-display text-4xl font-extrabold text-amber-100 mt-1">1st</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* #3 Bronze */}
                {third && (
                  <div className="flex flex-col items-center w-full sm:w-1/3 order-3 animate-fade-in">
                    <div className="flex flex-col items-center mb-4 text-center">
                      <div className="w-16 h-16 rounded-full bg-amber-900/10 border-4 border-amber-700/60 flex items-center justify-center text-amber-800 dark:text-amber-300 font-display text-2xl font-bold mb-2 shadow-lg">
                        {third.student.name.charAt(0)}
                      </div>
                      <p className="font-bold text-sm sm:text-base line-clamp-1">{third.student.name}</p>
                      <p className="text-xs text-muted-foreground">{third.student.division}</p>
                      <div className="flex items-center gap-1.5 mt-2 bg-amber-900/10 px-3 py-1 rounded-full border border-amber-700/30 shadow-sm">
                        <Diamond className="h-3.5 w-3.5 text-amber-600" />
                        <span className="text-xs font-extrabold text-amber-800 dark:text-amber-300">{third.points} pts</span>
                      </div>
                    </div>
                    <div className="w-full h-28 bg-gradient-to-b from-amber-600 to-amber-800 rounded-t-2xl flex items-start justify-center pt-4 shadow-inner">
                      <div className="flex flex-col items-center">
                        <Medal className="h-6 w-6 text-amber-100" />
                        <span className="font-display text-3xl font-extrabold text-amber-100 mt-1">3rd</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Full Rankings List */}
          <div className="bg-card border border-border rounded-3xl p-6 shadow-sm overflow-hidden">
            <h3 className="font-display text-xl font-bold mb-6 text-foreground">Rankings</h3>
            
            {leaderboard.length > 0 ? (
              <div className="divide-y divide-border/60">
                {leaderboard.map((item, index) => (
                  <div key={item.student.id} className="py-4 flex items-center justify-between gap-4 hover:bg-secondary/40 px-4 rounded-xl transition-colors">
                    <div className="flex items-center gap-4 min-w-0">
                      <span className={`w-8 text-center font-display text-lg font-bold shrink-0 ${index < 3 ? "text-amber-500" : "text-muted-foreground"}`}>
                        #{index + 1}
                      </span>
                      <div className="w-10 h-10 rounded-full bg-accent text-accent-foreground flex items-center justify-center font-bold text-sm shrink-0">
                        {item.student.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-foreground truncate">{item.student.name}</p>
                        <p className="text-xs text-muted-foreground">{item.student.division} {item.student.section ? `• Sec ${item.student.section}` : ""}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-6 shrink-0">
                      <div className="hidden sm:flex items-center gap-4 text-xs text-muted-foreground">
                        <span>{item.awardsCount} awards</span>
                        {item.starsCount > 0 && <span className="text-amber-500 font-semibold">{item.starsCount} Stars</span>}
                      </div>
                      <div className="flex items-center gap-1.5 bg-amber-500/10 px-3.5 py-1.5 rounded-full border border-amber-500/20">
                        <Diamond className="h-3.5 w-3.5 text-amber-500" />
                        <span className="text-sm font-extrabold text-amber-600 dark:text-amber-400">{item.points} pts</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16 text-muted-foreground">No leaderboard entries found.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
