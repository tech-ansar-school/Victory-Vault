import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, PencilSimple, Trash } from "@phosphor-icons/react";
import {
  useStore,
  starActions,
  studentActions,
  DIVISIONS,
  type Star,
  type Division,
  useIsLoading,
} from "@/lib/store";
import { TableRowSkeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ImageUpload } from "@/components/admin/image-upload";
import { StudentCombobox } from "@/components/admin/student-combobox";
import { DeleteConfirmDialog } from "@/components/admin/delete-confirm-dialog";
import { usePagination } from "@/hooks/use-pagination";
import { PaginationControls } from "@/components/ui/pagination-controls";

export const Route = createFileRoute("/admin/stars")({
  component: StarsAdmin,
});

function currentMonthLabel() {
  return new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

const empty = (): Omit<Star, "id"> => ({
  division: "Class V",
  section: "",
  studentId: undefined,
  month: currentMonthLabel(),
  studentName: "",
  photoUrl: "",
});

function StarsAdmin() {
  const stars = useStore((s) => s.stars);
  const loading = useIsLoading();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Star | null>(null);
  const [starToDelete, setStarToDelete] = useState<Star | null>(null);
  const [draft, setDraft] = useState<Omit<Star, "id">>(empty());

  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedStars,
    setCurrentPage,
    setPageSize,
  } = usePagination({
    items: stars,
    initialPageSize: 10,
  });

  function startCreate() {
    setEditing(null);
    setDraft(empty());
    setOpen(true);
  }
  function startEdit(s: Star) {
    setEditing(s);
    setDraft({ ...s });
    setOpen(true);
  }
  async function save() {
    if (!draft.studentName.trim()) return;

    const finalDraft = { ...draft };

    if (!finalDraft.studentId) {
      // Auto-create student if it doesn't exist
      const newStudent = await studentActions.create({
        name: finalDraft.studentName,
        division: finalDraft.division,
        section: finalDraft.section || "",
        photoUrl: finalDraft.photoUrl || undefined,
      });
      if (newStudent) {
        finalDraft.studentId = newStudent.id;
      }
    } else {
      // Update existing student's class/section and photo
      const patch: any = {
        division: finalDraft.division,
        section: finalDraft.section || "",
      };
      if (finalDraft.photoUrl) patch.photoUrl = finalDraft.photoUrl;

      await studentActions.update(finalDraft.studentId, patch);
    }

    if (editing) starActions.update(editing.id, finalDraft);
    else starActions.create(finalDraft);
    setOpen(false);
  }

  return (
    <div className="px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 lg:py-10 max-w-5xl w-full mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 sm:mb-8 gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold">
            Star of the Month
          </h1>
          <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-muted-foreground">
            Monthly spotlight students across divisions.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={startCreate}>
              <Plus className="h-4 w-4 mr-2" /> New star
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit star" : "New star"}</DialogTitle>
            </DialogHeader>
            <div className="grid md:grid-cols-2 gap-5">
              <div className="space-y-4">
                <ImageUpload
                  value={draft.photoUrl}
                  onChange={(url) => setDraft({ ...draft, photoUrl: url })}
                  label="Student Photo"
                  fallbackName={draft.studentName}
                />
              </div>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Student</Label>
                  <StudentCombobox
                    value={draft.studentName}
                    onSelectStudent={(stu) => {
                      if (stu) {
                        setDraft({
                          ...draft,
                          studentName: stu.name,
                          studentId: stu.id,
                          division: stu.division,
                          section: stu.section,
                          photoUrl: stu.photoUrl || draft.photoUrl,
                        });
                      }
                    }}
                    onChange={(val) => {
                      setDraft({
                        ...draft,
                        studentName: val,
                        studentId: undefined,
                      });
                    }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Division</Label>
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
                      value={draft.section || ""}
                      onChange={(e) => setDraft({ ...draft, section: e.target.value })}
                      placeholder="e.g. A, B, C"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Month</Label>
                  <Input
                    value={draft.month}
                    onChange={(e) => setDraft({ ...draft, month: e.target.value })}
                    placeholder="e.g. April 2026"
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

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">Photo</TableHead>
              <TableHead>Student Name</TableHead>
              <TableHead>Division</TableHead>
              <TableHead>Month</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && stars.length === 0 ? (
              <>
                <TableRowSkeleton columns={5} />
                <TableRowSkeleton columns={5} />
                <TableRowSkeleton columns={5} />
              </>
            ) : paginatedStars.length > 0 ? (
              paginatedStars.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <div className="h-10 w-10 shrink-0 rounded-full overflow-hidden bg-muted ring-1 ring-border">
                      <SmartImage
                        src={s.photoUrl}
                        alt={s.studentName}
                        fallbackName={s.studentName}
                        fallbackType="avatar"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </TableCell>
                  <TableCell className="font-medium whitespace-nowrap">{s.studentName}</TableCell>
                  <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                    {s.division} {s.section && `- ${s.section}`}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                    {s.month}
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
                        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => setStarToDelete(s)}
                        title="Delete"
                      >
                        <Trash className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                  No stars yet.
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
          itemLabel="stars"
          variant="table"
        />
      </div>

      <DeleteConfirmDialog
        open={!!starToDelete}
        onOpenChange={(isOpen) => !isOpen && setStarToDelete(null)}
        title="Delete Spotlight"
        description={
          starToDelete ? (
            <>
              Delete Star of the Month for{" "}
              <strong className="text-foreground">{starToDelete.studentName}</strong> (
              {starToDelete.month})?
            </>
          ) : null
        }
        onConfirm={async () => {
          if (starToDelete) {
            await starActions.remove(starToDelete.id);
            setStarToDelete(null);
          }
        }}
      />
    </div>
  );
}
