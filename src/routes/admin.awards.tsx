import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, PencilSimple, Trash, Tag, Stack } from "@phosphor-icons/react";
import {
  useStore, awardActions, studentActions, awardNameActions, DIVISIONS, PRIZES, AWARD_SECTIONS,
  type Award, type Division, useIsLoading,
} from "@/lib/store";
import { TableRowSkeleton } from "@/components/ui/skeleton";
import { SmartImage } from "@/components/ui/smart-image";
import { Button } from "@/components/ui/button";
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
import { AwardNameCombobox } from "@/components/admin/award-name-combobox";
import { SubcategoryCombobox } from "@/components/admin/subcategory-combobox";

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
    citation: "",
    photoUrl: "",
    subcategory: "",
    sectionLabel: "",
  };
}

function AwardsAdmin() {
  const awardNames = useStore((s) => s.awardNames);
  const awards = useStore((s) => s.awards);
  const loading = useIsLoading();
  const [filterCat, setFilterCat] = useState<string>("All");
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Award | null>(null);

  const defaultAwn = awardNames[0];
  const [draft, setDraft] = useState<DraftAward>(emptyDraft(defaultAwn?.id ?? "", defaultAwn?.name ?? ""));

  // Derive the selected award name object — used for subcategory datalist suggestions and hint text.
  // Match by ID first (clean selection), then fall back to name match (freetext combobox).
  const selectedAwardName = useMemo(
    () =>
      awardNames.find((n) => n.id === draft.awardNameId) ??
      awardNames.find((n) => n.name.toLowerCase() === draft.awardNameStr.toLowerCase()),
    [awardNames, draft.awardNameId, draft.awardNameStr]
  );

  const filtered = useMemo(
    () => awards.filter((a) => filterCat === "All" || a.awardNameId === filterCat),
    [awards, filterCat],
  );

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const paginatedAwards = useMemo(() => {
    return filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);
  }, [filtered, currentPage]);

  function handleFilterCatChange(id: string) {
    setFilterCat(id);
    setCurrentPage(1);
  }

  function startCreate() {
    setEditing(null);
    setDraft(emptyDraft(awardNames[0]?.id ?? "", awardNames[0]?.name ?? ""));
    setOpen(true);
  }
  function startEdit(a: Award) {
    setEditing(a);
    const awn = awardNames.find((n) => n.id === a.awardNameId);
    setDraft({ ...a, awardNameStr: awn?.name || "" });
    setOpen(true);
  }
  async function save() {
    if (!draft.recipientName.trim() || !draft.awardNameStr.trim()) return;

    let finalDraft = { ...draft };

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
        // Add new subcategory to the award name's list if it's not there already
        const newSub = finalDraft.subcategory?.trim();
        if (newSub && !awn.subcategories.includes(newSub)) {
          awardNamePatch.subcategories = [...awn.subcategories, newSub];
        }
        // Auto-enable hasSections if a section was chosen but hasSections was off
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
    <div className="px-8 py-10 max-w-6xl">
      <div className="flex items-end justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-4xl">Awards</h1>
          <p className="mt-2 text-muted-foreground">Add winners under any award name. Upload a photo per award.</p>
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
            <div className="grid md:grid-cols-2 gap-5">
              <ImageUpload value={draft.photoUrl} onChange={(v) => setDraft({ ...draft, photoUrl: v })} label="Recipient photo" />
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label>Award Name</Label>
                  <AwardNameCombobox
                    value={draft.awardNameStr}
                    onChange={(val) => setDraft({ ...draft, awardNameStr: val, awardNameId: "", subcategory: "", sectionLabel: "" })}
                    onSelectAwardName={(a) => setDraft({ ...draft, awardNameStr: a.name, awardNameId: a.id, subcategory: "", sectionLabel: "" })}
                  />
                </div>

                {/* Sub-category — regular combobox dropdown style; new values auto-added to award name on save */}
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5"><Tag className="h-3.5 w-3.5" /> Sub-category <span className="text-muted-foreground font-normal">(optional)</span></Label>
                  <SubcategoryCombobox
                    value={draft.subcategory || ""}
                    onChange={(val) => setDraft({ ...draft, subcategory: val })}
                    options={selectedAwardName?.subcategories ?? []}
                    disabled={!draft.awardNameStr.trim()}
                  />
                  {selectedAwardName && (selectedAwardName.subcategories ?? []).length === 0 && (
                    <p className="text-[11px] text-muted-foreground">Type a new sub-category — it will be saved automatically.</p>
                  )}
                </div>

                {/* Section — always-active static dropdown; auto-enables hasSections on award name when used */}
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5"><Layers className="h-3.5 w-3.5" /> Section <span className="text-muted-foreground font-normal">(optional)</span></Label>
                  <select
                    value={draft.sectionLabel || ""}
                    onChange={(e) => setDraft({ ...draft, sectionLabel: e.target.value })}
                    disabled={!draft.awardNameStr.trim()}
                    className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">— No section —</option>
                    {AWARD_SECTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Prize</Label>
                    <select
                      value={draft.prize}
                      onChange={(e) => setDraft({ ...draft, prize: e.target.value })}
                      className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                    >
                      {PRIZES.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Date</Label>
                    <Input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Recipient Student</Label>
                  <StudentCombobox
                    value={draft.recipientName}
                    onChange={(val) => setDraft({ ...draft, recipientName: val, studentId: undefined })}
                    onSelectStudent={(s) => setDraft({ ...draft, recipientName: s.name, studentId: s.id, division: s.division, section: s.section, photoUrl: draft.photoUrl || s.photoUrl || "" })}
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
                      {DIVISIONS.map((d) => <option key={d} value={d}>{d}</option>)}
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
              <div className="md:col-span-2 space-y-1.5">
                <Label>Citation</Label>
                <Textarea value={draft.citation} onChange={(e) => setDraft({ ...draft, citation: e.target.value })} rows={3} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={save}>{editing ? "Save changes" : "Create"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <button onClick={() => handleFilterCatChange("All")} className={`px-3 py-1.5 rounded-full text-xs font-medium ${filterCat === "All" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>All</button>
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
              <TableHead>Division</TableHead>
              <TableHead>Prize</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => <TableRowSkeleton key={i} cols={6} />)
            ) : (
              <>
                {paginatedAwards.map((a) => {
                  const awn = awardNames.find((c) => c.id === a.awardNameId);
                  return (
                    <TableRow key={a.id}>
                      <TableCell>
                        <div className="h-10 w-10 shrink-0 rounded-full overflow-hidden bg-muted">
                          <SmartImage src={a.photoUrl} alt={a.recipientName} fallbackName={a.recipientName} fallbackType="avatar" className="w-full h-full object-cover" />
                        </div>
                      </TableCell>
                      <TableCell className="font-medium whitespace-nowrap">{a.recipientName}</TableCell>
                      <TableCell>
                        {awn && <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground whitespace-nowrap">{awn.name}</span>}
                        {a.subcategory && (
                          <span className="ml-1 text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary whitespace-nowrap">
                            {a.subcategory}
                          </span>
                        )}
                        {a.sectionLabel && (
                          <span className="ml-1 text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 whitespace-nowrap">
                            {a.sectionLabel}
                          </span>
                        )}
                        <p className="text-xs text-muted-foreground line-clamp-1 mt-1">{a.citation}</p>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                        {a.division} {a.section && `- ${a.section}`}
                      </TableCell>
                      <TableCell>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full text-emerald-deep whitespace-nowrap" style={{ background: "var(--gold)" }}>{a.prize}</span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => startEdit(a)} title="Edit">
                            <PencilSimple className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => { if (confirm(`Delete award for ${a.recipientName}?`)) awardActions.remove(a.id); }} title="Delete">
                            <Trash className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {paginatedAwards.length === 0 && awardNames.length > 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                      No awards found.
                    </TableCell>
                  </TableRow>
                )}
              </>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Panel */}
      {!loading && totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between p-4 bg-card border border-border rounded-xl">
          <span className="text-sm text-muted-foreground">
            Showing <span className="font-semibold">{Math.min(filtered.length, (currentPage - 1) * ITEMS_PER_PAGE + 1)}</span> to{" "}
            <span className="font-semibold">{Math.min(filtered.length, currentPage * ITEMS_PER_PAGE)}</span> of{" "}
            <span className="font-semibold">{filtered.length}</span> awards
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <div className="flex items-center px-3 text-sm font-medium">
              Page {currentPage} of {totalPages}
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}