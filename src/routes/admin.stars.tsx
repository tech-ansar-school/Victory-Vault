import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, PencilSimple, Trash } from "@phosphor-icons/react";
import {
  useStore, starActions, studentActions, DIVISIONS, type Star, type Division,
} from "@/lib/store";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { ImageUpload } from "@/components/admin/image-upload";
import { StudentCombobox } from "@/components/admin/student-combobox";
import { DeleteConfirmDialog } from "@/components/admin/delete-confirm-dialog";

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
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Star | null>(null);
  const [starToDelete, setStarToDelete] = useState<Star | null>(null);
  const [draft, setDraft] = useState<Omit<Star, "id">>(empty());

  function startCreate() { setEditing(null); setDraft(empty()); setOpen(true); }
  function startEdit(s: Star) { setEditing(s); setDraft({ ...s }); setOpen(true); }
  async function save() {
    if (!draft.studentName.trim()) return;
    
    let finalDraft = { ...draft };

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
    <div className="px-8 py-10 max-w-5xl">
      <div className="flex items-end justify-between mb-8">
        <div>
          <h1 className="font-display text-4xl">Star of the Month</h1>
          <p className="mt-2 text-muted-foreground">Monthly spotlight students across divisions.</p>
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
                <ImageUpload value={draft.photoUrl} onChange={(url) => setDraft({ ...draft, photoUrl: url })} label="Student Photo" fallbackName={draft.studentName} />
              </div>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Student</Label>
                  <StudentCombobox
                    value={draft.studentName}
                    division={draft.division}
                    section={draft.section}
                    photoUrl={draft.photoUrl}
                    onSelect={(stu) => {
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
                    <Select value={draft.division} onValueChange={(v) => setDraft({ ...draft, division: v as Division })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {DIVISIONS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                      </SelectContent>
                    </Select>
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
                  <Input value={draft.month} onChange={(e) => setDraft({ ...draft, month: e.target.value })} placeholder="e.g. April 2026" />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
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
            {stars.map((s) => (
              <TableRow key={s.id}>
                <TableCell>
                  <div className="h-10 w-10 shrink-0 rounded-full overflow-hidden bg-muted ring-1 ring-border">
                    <SmartImage src={s.photoUrl} alt={s.studentName} fallbackName={s.studentName} fallbackType="avatar" className="w-full h-full object-cover" />
                  </div>
                </TableCell>
                <TableCell className="font-medium whitespace-nowrap">{s.studentName}</TableCell>
                <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                  {s.division} {s.section && `- ${s.section}`}
                </TableCell>
                <TableCell className="text-muted-foreground text-sm whitespace-nowrap">{s.month}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => startEdit(s)} title="Edit">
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
            ))}
            {stars.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                  No stars yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <DeleteConfirmDialog
        open={!!starToDelete}
        onOpenChange={(isOpen) => !isOpen && setStarToDelete(null)}
        title="Delete Spotlight"
        description={
          starToDelete ? (
            <>
              Delete Star of the Month for <strong className="text-foreground">{starToDelete.studentName}</strong> ({starToDelete.month})?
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