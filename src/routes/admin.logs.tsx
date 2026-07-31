import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  MagnifyingGlass,
  ShieldCheck,
  ClockCounterClockwise,
  CalendarBlank,
  Info,
  CaretLeft,
  CaretRight,
  CaretDoubleLeft,
  CaretDoubleRight,
} from "@phosphor-icons/react";
import { useStore } from "@/lib/store";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/admin/logs")({
  component: LogsAdmin,
});

function LogsAdmin() {
  const currentUser = useStore((s) => s.user);
  const logs = useStore((s) => s.actionLogs);

  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Authorization check: only admin and super_admin can see logs
  const isAuthorized = currentUser && (currentUser.role === "admin" || currentUser.role === "super_admin");

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return logs.filter(
      (l) =>
        !q ||
        l.actorEmail.toLowerCase().includes(q) ||
        l.actionType.toLowerCase().includes(q) ||
        l.entityType.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q)
    );
  }, [logs, searchQuery]);

  // Reset page when search or pageSize changes
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPageSize(Number(e.target.value));
    setCurrentPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const validCurrentPage = Math.min(currentPage, totalPages);

  const paginatedLogs = useMemo(() => {
    const start = (validCurrentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, validCurrentPage, pageSize]);

  const startItem = filtered.length === 0 ? 0 : (validCurrentPage - 1) * pageSize + 1;
  const endItem = Math.min(validCurrentPage * pageSize, filtered.length);

  if (!isAuthorized) {
    return (
      <div className="px-8 py-16 text-center max-w-md mx-auto">
        <ShieldCheck className="h-16 w-16 text-destructive mx-auto mb-4" />
        <h2 className="font-display text-2xl font-bold text-foreground">Access Denied</h2>
        <p className="mt-2 text-muted-foreground">You do not have permission to view action logs. Please contact your administrator if you require access.</p>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-8 py-10 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-4xl flex items-center gap-3">
          <ClockCounterClockwise className="h-8 w-8 text-muted-foreground" />
          Audit Logs
        </h1>
        <p className="mt-2 text-muted-foreground">Track console changes, insertions, and deletions to monitor database operations.</p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative max-w-sm w-full">
          <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            type="search" 
            placeholder="Search logs by user, action, details..." 
            value={searchQuery}
            onChange={handleSearchChange}
            className="pl-9 rounded-xl"
          />
        </div>

        <div className="flex items-center gap-3 text-xs sm:text-sm text-muted-foreground">
          <span>Rows per page:</span>
          <select
            value={pageSize}
            onChange={handlePageSizeChange}
            className="h-9 px-2.5 rounded-xl border border-input bg-background font-semibold focus:outline-none focus:ring-2 focus:ring-primary/50 text-xs"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Entity</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="w-[180px]">Timestamp</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedLogs.map((l) => (
              <TableRow key={l.id} className="hover:bg-secondary/20">
                <TableCell className="font-medium whitespace-nowrap text-xs sm:text-sm">{l.actorEmail}</TableCell>
                <TableCell>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                    l.actionType === "create" ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300" :
                    l.actionType === "update" ? "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300" :
                    l.actionType === "delete" ? "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300" : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200"
                  }`}>
                    {l.actionType}
                  </span>
                </TableCell>
                <TableCell className="whitespace-nowrap capitalize text-xs font-semibold text-muted-foreground">
                  {l.entityType.replace("_", " ")}
                </TableCell>
                <TableCell className="max-w-md text-xs sm:text-sm text-foreground">
                  <div className="flex items-start gap-2">
                    <Info className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
                    <span>{l.details}</span>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
                    <CalendarBlank className="h-3 w-3" />
                    {new Date(l.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {paginatedLogs.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                  No logs found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {/* Pagination Footer Toolbar */}
        <div className="p-4 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 bg-secondary/20">
          <p className="text-xs text-muted-foreground font-medium">
            Showing <span className="font-bold text-foreground">{startItem}</span> to{" "}
            <span className="font-bold text-foreground">{endItem}</span> of{" "}
            <span className="font-bold text-foreground">{filtered.length}</span> audit logs
          </p>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(1)}
              disabled={validCurrentPage === 1}
              className="h-8 w-8 p-0 rounded-lg"
              title="First Page"
            >
              <CaretDoubleLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={validCurrentPage === 1}
              className="h-8 w-8 p-0 rounded-lg"
              title="Previous Page"
            >
              <CaretLeft className="h-4 w-4" />
            </Button>

            <span className="px-3 text-xs font-bold text-foreground">
              Page {validCurrentPage} of {totalPages}
            </span>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={validCurrentPage === totalPages}
              className="h-8 w-8 p-0 rounded-lg"
              title="Next Page"
            >
              <CaretRight className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(totalPages)}
              disabled={validCurrentPage === totalPages}
              className="h-8 w-8 p-0 rounded-lg"
              title="Last Page"
            >
              <CaretDoubleRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
