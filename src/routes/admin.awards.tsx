import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, PencilSimple, Trash, Tag, Stack, Warning } from "@phosphor-icons/react";
import {
  useStore,
  awardActions,
  studentActions,
  awardNameActions,
  DIVISIONS,
  PRIZES,
  AWARD_SECTIONS,
  type Award,
  type Division,
  useIsLoading,
} from "@/lib/store";
import { TableRowSkeleton } from "@/components/ui/skeleton";
import { SmartImage } from "@/components/ui/smart-image";
import { Button } from "@/components/ui/button";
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
import { AwardNameCombobox } from "@/components/admin/award-name-combobox";
import { SubcategoryCombobox } from "@/components/admin/subcategory-combobox";
import { DeleteConfirmDialog } from "@/components/admin/delete-confirm-dialog";
import { usePagination } from "@/hooks/use-pagination";
import { PaginationControls } from "@/components/ui/pagination-controls";

export const Route = createFileRoute("/admin/awards")({
  component: AwardsAdmin,
});

const today = () => new Date().toISOString().slice(0, 10);

type DraftAward = Omit<Award, "id"> & { awardNameStr: string };

function emptyDraft(awardNameId: string, awardNameStr: string): DraftAward {
  return {
    awardNameId,
    awardNameStr,
    prize: "1st Prize",
    recipientName: "",
    division: "Class V",
    section: "",
    studentId: undefined,
    date: today(),
    photoUrl: "",
    subcategory: "",
    sectionLabel: "",
  };
}

function getPrizeGrade(prize: string) {
  const p = prize.toLowerCase();
  if (p.includes("1st") || p.includes("gold") || p.includes("champion") || p.includes("winner"))
    return "gold";
  if (p.includes("2nd") || p.includes("silver") || p.includes("runner")) return "silver";
  if (p.includes("3rd") || p.includes("bronze")) return "bronze";
  return "special";
}

function findDuplicatePrize(
  awards: Award[],
  currentEditingId: string | undefined,
  targetAwardNameId: string,
  targetAwardNameStr: string,
  targetSectionLabel: string | undefined,
  targetSubcategory: string | undefined,
  targetPrize: string,
): Award | undefined {
  const targetGrade = getPrizeGrade(targetPrize);
  if (targetGrade === "special") return undefined; // Special / Honourable mentions allow multiple

  const normalizedSection = (targetSectionLabel || "").trim().toLowerCase();
  const normalizedSubcategory = (targetSubcategory || "").trim().toLowerCase();
  const normalizedAwnStr = targetAwardNameStr.trim().toLowerCase();

  return awards.find((a) => {
    if (currentEditingId && a.id === currentEditingId) return false;

    // Check if Award Name matches (either by ID or string name)
    const matchesAwn =
      (targetAwardNameId && a.awardNameId === targetAwardNameId) ||
      a.awardNameId === targetAwardNameStr;

    if (!matchesAwn) return false;

    // Check Section match
    const aSection = (a.sectionLabel || "").trim().toLowerCase();
    if (aSection !== normalizedSection) return false;

    // Check Subcategory match
    const aSub = (a.subcategory || "").trim().toLowerCase();
    if (aSub !== normalizedSubcategory) return false;

    // Check Prize Grade match (e.g. 1st Prize vs 1st Prize or Gold vs Gold)
    const aGrade = getPrizeGrade(a.prize);
    return aGrade === targetGrade;
  });
}

function AwardsAdmin() {
  const awardNames = useStore((s) => s.awardNames);
  const awards = useStore((s) => s.awards);
  const loading = useIsLoading();
  const [filterCat, setFilterCat] = useState<string>("All");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Award | null>(null);
  const [awardToDelete, setAwardToDelete] = useState<Award | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const defaultAwn = awardNames[0];
  const [draft, setDraft] = useState<DraftAward>(
    emptyDraft(defaultAwn?.id ?? "", defaultAwn?.name ?? ""),
  );

  // Derive selected award name object for subcategories
  const selectedAwardName = useMemo(
    () =>
      awardNames.find((n) => n.id === draft.awardNameId) ??
      awardNames.find((n) => n.name.toLowerCase() === draft.awardNameStr.toLowerCase()),
    [awardNames, draft.awardNameId, draft.awardNameStr],
  );

  // Active duplicate conflict check for real-time form feedback
  const activeConflict = useMemo(() => {
    if (!draft.awardNameStr.trim()) return undefined;
    return findDuplicatePrize(
      awards,
      editing?.id,
      draft.awardNameId,
      draft.awardNameStr,
      draft.sectionLabel,
      draft.subcategory,
      draft.prize,
    );
  }, [awards, editing, draft]);

  const filtered = useMemo(
    () => awards.filter((a) => filterCat === "All" || a.awardNameId === filterCat),
    [awards, filterCat],
  );

  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedAwards,
    setCurrentPage,
    setPageSize,
    resetPage,
  } = usePagination({
    items: filtered,
    initialPageSize: 10,
  });

  function handleFilterCatChange(id: string) {
    setFilterCat(id);
    resetPage();
  }

  function startCreate() {
    setEditing(null);
    setValidationError(null);
    setDraft(emptyDraft(awardNames[0]?.id ?? "", awardNames[0]?.name ?? ""));
    setOpen(true);
  }

  function startEdit(a: Award) {
    setEditing(a);
    setValidationError(null);
    const awn = awardNames.find((n) => n.id === a.awardNameId);
    setDraft({ ...a, awardNameStr: awn?.name || "" });
    setOpen(true);
  }

  async function save() {
    setValidationError(null);

    if (!draft.recipientName.trim() || !draft.awardNameStr.trim()) {
      setValidationError("Recipient name and Award name are required.");
      return;
    }

    // Check Prize Conflict: Only 1 First, 1 Second, 1 Third per (Award Name + Subcategory + Section)
    const duplicate = findDuplicatePrize(
      awards,
      editing?.id,
      draft.awardNameId,
      draft.awardNameStr,
      draft.sectionLabel,
      draft.subcategory,
      draft.prize,
    );

    if (duplicate) {
      const prizeName = draft.prize;
      const awnName = draft.awardNameStr || "this award";
      const secName = draft.sectionLabel ? ` in ${draft.sectionLabel}` : "";
      const subName = draft.subcategory ? ` (${draft.subcategory})` : "";

      setValidationError(
        `A ${prizeName} has already been awarded to "${duplicate.recipientName}" for ${awnName}${subName}${secName}. Each event section can only have one 1st, 2nd, and 3rd place prize.`,
      );
      return;
    }

    const finalDraft = { ...draft };

    if (!finalDraft.studentId) {
      const newStudent = await studentActions.create({
        name: finalDraft.recipientName,
        division: finalDraft.division,
        section: finalDraft.section || "",
        photoUrl: finalDraft.photoUrl || undefined,
      });
      if (newStudent) {
        finalDraft.studentId = newStudent.id;
      }
    } else {
      const patch: any = {
        division: finalDraft.division,
        section: finalDraft.section || "",
      };
      if (finalDraft.photoUrl) patch.photoUrl = finalDraft.photoUrl;
      await studentActions.update(finalDraft.studentId, patch);
    }

    // Create award name if it doesn't exist yet
    if (!finalDraft.awardNameId) {
      const newAwn = await awardNameActions.create({
        name: finalDraft.awardNameStr,
        description: "",
        color: "#c9a84c",
        subcategories: finalDraft.subcategory ? [finalDraft.subcategory] : [],
        hasSections: !!finalDraft.sectionLabel,
      });
      if (newAwn) finalDraft.awardNameId = newAwn.id;
    } else {
      // Auto-sync subcategory and section settings back to the award name
      const awn = awardNames.find((n) => n.id === finalDraft.awardNameId);
      if (awn) {
        const awardNamePatch: Parameters<typeof awardNameActions.update>[1] = {};
        const newSub = finalDraft.subcategory?.trim();
        if (newSub && !awn.subcategories.includes(newSub)) {
          awardNamePatch.subcategories = [...awn.subcategories, newSub];
        }
        if (finalDraft.sectionLabel && !awn.hasSections) {
          awardNamePatch.hasSections = true;
        }
        if (Object.keys(awardNamePatch).length > 0) {
          await awardNameActions.update(finalDraft.awardNameId, awardNamePatch);
        }
      }
    }

    if (editing) awardActions.update(editing.id, finalDraft);
    else awardActions.create(finalDraft);
    setOpen(false);
  }

  return (
    <div className="px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 lg:py-10 max-w-6xl w-full mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold">Awards</h1>
          <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-muted-foreground">
            Add winners under any award name. Upload a photo per award.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={startCreate}>
              <Plus className="h-4 w-4 mr-2" /> New award
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit award" : "New award"}</DialogTitle>
            </DialogHeader>

            {/* Validation Error Alert */}
            {validationError && (
              <div className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs font-semibold flex items-center gap-2 mb-2">
                <Warning className="h-4.5 w-4.5 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-5">
              <ImageUpload
                value={draft.photoUrl}
                onChange={(v) => setDraft({ ...draft, photoUrl: v })}
                label="Recipient photo"
                fallbackName={draft.recipientName}
              />
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label>Award Name</Label>
                  <AwardNameCombobox
                    value={draft.awardNameStr}
                    onChange={(val) => {
                      setValidationError(null);
                      setDraft({
                        ...draft,
                        awardNameStr: val,
                        awardNameId: "",
                        subcategory: "",
                        sectionLabel: "",
                      });
                    }}
                    onSelectAwardName={(a) => {
                      setValidationError(null);
                      setDraft({
                        ...draft,
                        awardNameStr: a.name,
                        awardNameId: a.id,
                        subcategory: "",
                        sectionLabel: "",
                      });
                    }}
                  />
                </div>

                {/* Sub-category */}
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5" /> Sub-category{" "}
                    <span className="text-muted-foreground font-normal">(optional)</span>
                  </Label>
                  <SubcategoryCombobox
                    value={draft.subcategory || ""}
                    onChange={(val) => {
                      setValidationError(null);
                      setDraft({ ...draft, subcategory: val });
                    }}
                    options={selectedAwardName?.subcategories ?? []}
                    disabled={!draft.awardNameStr.trim()}
                  />
                </div>

                {/* Section */}
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5">
                    <Stack className="h-3.5 w-3.5" /> Section{" "}
                    <span className="text-muted-foreground font-normal">(optional)</span>
                  </Label>
                  <select
                    value={draft.sectionLabel || ""}
                    onChange={(e) => {
                      setValidationError(null);
                      setDraft({ ...draft, sectionLabel: e.target.value });
                    }}
                    disabled={!draft.awardNameStr.trim()}
                    className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">- No section -</option>
                    {AWARD_SECTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Prize</Label>
                    <select
                      value={draft.prize}
                      onChange={(e) => {
                        setValidationError(null);
                        setDraft({ ...draft, prize: e.target.value });
                      }}
                      className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                    >
                      {PRIZES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                    {activeConflict && (
                      <p className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold mt-1">
                        ⚠️ {draft.prize} is already assigned to {activeConflict.recipientName} for
                        this event section.
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label>Date</Label>
                    <Input
                      type="date"
                      value={draft.date}
                      onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Recipient Student</Label>
                  <StudentCombobox
                    value={draft.recipientName}
                    onChange={(val) =>
                      setDraft({ ...draft, recipientName: val, studentId: undefined })
                    }
                    onSelectStudent={(s) =>
                      setDraft({
                        ...draft,
                        recipientName: s.name,
                        studentId: s.id,
                        division: s.division,
                        section: s.section,
                        photoUrl: draft.photoUrl || s.photoUrl || "",
                      })
                    }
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
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={save} disabled={!!activeConflict}>
                {editing ? "Save changes" : "Create"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <button
          onClick={() => handleFilterCatChange("All")}
          className={`px-3 py-1.5 rounded-full text-xs font-medium ${filterCat === "All" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}
        >
          All
        </button>
        {awardNames.map((c) => (
          <button
            key={c.id}
            onClick={() => handleFilterCatChange(c.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium ${filterCat === c.id ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {awardNames.length === 0 && (
        <div className="p-6 rounded-xl border border-dashed border-border bg-secondary/40 text-sm text-muted-foreground mb-6">
          Create an award name first to add awards.
        </div>
      )}

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">Photo</TableHead>
              <TableHead>Recipient</TableHead>
              <TableHead>Award Name</TableHead>
              <TableHead>Sub-category</TableHead>
              <TableHead>Section</TableHead>
              <TableHead>Prize</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRowSkeleton columns={7} rows={5} />
            ) : paginatedAwards.length > 0 ? (
              paginatedAwards.map((a) => {
                const awn = awardNames.find((n) => n.id === a.awardNameId);
                return (
                  <TableRow key={a.id}>
                    <TableCell>
                      <div className="w-10 h-10 rounded-lg overflow-hidden bg-secondary border border-border">
                        <SmartImage
                          src={a.photoUrl}
                          alt={a.recipientName}
                          fallbackName={a.recipientName}
                          fallbackType="avatar"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="font-semibold text-foreground">{a.recipientName}</p>
                      <p className="text-xs text-muted-foreground">
                        {a.division} {a.section ? `(${a.section})` : ""}
                      </p>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium text-foreground">{awn?.name || "-"}</span>
                    </TableCell>
                    <TableCell>
                      {a.subcategory ? (
                        <span className="inline-block text-xs font-medium px-2 py-0.5 rounded bg-secondary text-secondary-foreground">
                          {a.subcategory}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {a.sectionLabel ? (
                        <span className="inline-block text-xs font-medium px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400">
                          {a.sectionLabel}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="inline-block text-xs font-extrabold px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
                        {a.prize}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => startEdit(a)} title="Edit">
                          <PencilSimple className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => setAwardToDelete(a)}
                          title="Delete"
                        >
                          <Trash className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  No awards added yet.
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
          itemLabel="awards"
          variant="table"
        />
      </div>

      <DeleteConfirmDialog
        open={!!awardToDelete}
        onOpenChange={(isOpen) => !isOpen && setAwardToDelete(null)}
        title="Delete Award"
        description={
          awardToDelete ? (
            <>
              Delete award for{" "}
              <strong className="text-foreground">{awardToDelete.recipientName}</strong> (
              {awardToDelete.prize})?
            </>
          ) : null
        }
        onConfirm={async () => {
          if (awardToDelete) {
            await awardActions.remove(awardToDelete.id);
            setAwardToDelete(null);
          }
        }}
      />
    </div>
  );
}
