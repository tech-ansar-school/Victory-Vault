import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { MagnifyingGlass, ShieldCheck, ClockCounterClockwise, CalendarBlank, Info } from "@phosphor-icons/react";
import { useStore } from "@/lib/store";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/admin/logs")({
  component: LogsAdmin,
});

function LogsAdmin() {
  const currentUser = useStore((s) => s.user);
  const logs = useStore((s) => s.actionLogs);

  const [searchQuery, setSearchQuery] = useState("");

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
    <div className="px-8 py-10 max-w-6xl">
      <div className="mb-8">
        <h1 className="font-display text-4xl flex items-center gap-3">
          <ClockCounterClockwise className="h-8 w-8 text-muted-foreground" />
          Audit Logs
        </h1>
        <p className="mt-2 text-muted-foreground">Track console changes, insertions, and deletions to monitor database operations.</p>
      </div>

      <div className="relative mb-6 max-w-sm">
        <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input 
          type="search" 
          placeholder="Search logs by user, action, details..." 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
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
            {filtered.map(l => (
              <TableRow key={l.id} className="hover:bg-secondary/20">
                <TableCell className="font-medium whitespace-nowrap">{l.actorEmail}</TableCell>
                <TableCell>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                    l.actionType === "create" ? "bg-green-100 text-green-800" :
                    l.actionType === "update" ? "bg-blue-100 text-blue-800" :
                    l.actionType === "delete" ? "bg-red-100 text-red-800" : "bg-slate-100 text-slate-800"
                  }`}>
                    {l.actionType}
                  </span>
                </TableCell>
                <TableCell className="whitespace-nowrap capitalize text-xs font-semibold text-muted-foreground">
                  {l.entityType.replace("_", " ")}
                </TableCell>
                <TableCell className="max-w-md text-sm text-foreground">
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
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                  No logs found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
