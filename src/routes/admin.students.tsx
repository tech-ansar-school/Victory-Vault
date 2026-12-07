import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { MagnifyingGlass, PencilSimple, Trash, Plus } from "@phosphor-icons/react";
import { useStore, studentActions, type Student, DIVISIONS, type Division } from "@/lib/store";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { DeleteConfirmDialog } from "@/components/admin/delete-confirm-dialog";
import { usePagination } from "@/hooks/use-pagination";
import { PaginationControls } from "@/components/ui/pagination-controls";

export const Route = createFileRoute("/admin/students")({
  component: StudentsAdmin,
});

function emptyDraft(): Omit<Student, "id"> {
  return { name: "", division: "Class V", section: "" };
}

function StudentsAdmin() {
  const students = useStore((s) => s.students);
  const awards = useStore((s) => s.awards);
  const stars = useStore((s) => s.stars);

  const [searchQuery, setSearchQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);
  const [draft, setDraft] = useState<Omit<Student, "id">>(emptyDraft());

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return students.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.division.toLowerCase().includes(q) ||
        s.section.toLowerCase().includes(q),
    );
  }, [students, searchQuery]);

  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedStudents,
    setCurrentPage,
    setPageSize,
    resetPage,
  } = usePagination({
    items: filtered,
    initialPageSize: 10,
  });

  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    resetPage();
  };

  function startCreate() {
    setEditing(null);
    setDraft(emptyDraft());
    setOpen(true);
  }

  function startEdit(s: Student) {
    setEditing(s);
    setDraft({ ...s });
    setOpen(true);
  }

  async function save() {
    if (!draft.name.trim()) return;
    if (editing) await studentActions.update(editing.id, draft);
    else await studentActions.create(draft);
    setOpen(false);
  }

  return (
    <div className="px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 lg:py-10 max-w-5xl w-full mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 sm:mb-8 gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold">Students</h1>
          <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-muted-foreground">
            Manage centralized student directory and view aggregate awards.
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={startCreate}>
              <Plus className="h-4 w-4 mr-2" /> New Student
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? "Edit Student" : "New Student"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label>Student Name</Label>
                <Input
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="e.g. Mohamed"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Class / Division</Label>
                  <select
                    value={draft.division}
                    onChange={(e) => setDraft({ ...draft, division: e.target.value as Division })}
                    className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                  >
                    {DIVISIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Section (Optional)</Label>
                  <Input
                    value={draft.section}
                    onChange={(e) => setDraft({ ...draft, section: e.target.value })}
                    placeholder="e.g. A, B, C"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={save}>{editing ? "Save changes" : "Create"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative mb-6 max-w-sm">
        <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search students..."
          value={searchQuery}
          onChange={(e) => handleSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student Name</TableHead>
              <TableHead>Class & Section</TableHead>
              <TableHead className="text-center">Total Awards</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedStudents.map((s) => {
              const awdCount = awards.filter((a) => a.studentId === s.id).length;
              const starCount = stars.filter((st) => st.studentId === s.id).length;
              const total = awdCount + starCount;

              return (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {s.division} {s.section && `- ${s.section}`}
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="inline-flex items-center justify-center bg-secondary text-secondary-foreground text-xs font-bold rounded-full h-6 min-w-6 px-2">
                      {total}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => startEdit(s)}
                        title="Edit"
                      >
                        <PencilSimple className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:bg-destructive/10"
                        onClick={() => setStudentToDelete(s)}
                        title="Delete"
                      >
                        <Trash className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="h-32 text-center text-muted-foreground">
                  No students found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        <PaginationControls
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          itemLabel="students"
          variant="table"
        />
      </div>

      <DeleteConfirmDialog
        open={!!studentToDelete}
        onOpenChange={(isOpen) => !isOpen && setStudentToDelete(null)}
        title="Delete Student"
        description={
          studentToDelete ? (
            <>
              Delete student <strong className="text-foreground">{studentToDelete.name}</strong> (
              {studentToDelete.division}
              {studentToDelete.section ? ` - ${studentToDelete.section}` : ""})?
            </>
          ) : null
        }
        onConfirm={async () => {
          if (studentToDelete) {
            await studentActions.remove(studentToDelete.id);
            setStudentToDelete(null);
          }
        }}
      />
    </div>
  );
}
