import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo, useRef, KeyboardEvent } from "react";
import { Plus, PencilSimple, Trash, LockKey, X, Stack, Tag } from "@phosphor-icons/react";
import { useStore, awardNameActions, type AwardName, AWARD_SECTIONS } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { DeleteConfirmDialog } from "@/components/admin/delete-confirm-dialog";

export const Route = createFileRoute("/admin/award-names")({
  component: AwardNamesPage,
});

const empty = (): Omit<AwardName, "id"> => ({
  name: "",
  description: "",
  color: "#c9a84c",
  subcategories: [],
  hasSections: false,
});

function SubcategoryChipInput({
  value,
  onChange,
  locked,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  locked: boolean;
}) {
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function addChip(raw: string) {
    const tag = raw.trim();
    if (!tag) return;
    if (value.map((v) => v.toLowerCase()).includes(tag.toLowerCase())) {
      setInput("");
      return;
    }
    onChange([...value, tag]);
    setInput("");
  }

  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addChip(input);
    } else if (e.key === "Backspace" && input === "" && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div
      className={`flex flex-wrap gap-1.5 min-h-[42px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm transition-colors ${locked ? "opacity-60 pointer-events-none" : "cursor-text"}`}
      onClick={() => !locked && inputRef.current?.focus()}
    >
      {value.map((chip) => (
        <span
          key={chip}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium"
        >
          {chip}
          {!locked && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onChange(value.filter((v) => v !== chip)); }}
              className="hover:text-destructive transition-colors"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </span>
      ))}
      {!locked && (
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKey}
          onBlur={() => addChip(input)}
          placeholder={value.length === 0 ? "Type a sub-category and press Enter…" : "Add another…"}
          className="flex-1 min-w-[120px] bg-transparent outline-none placeholder:text-muted-foreground text-xs"
        />
      )}
    </div>
  );
}

function AwardNamesPage() {
  const awardNames = useStore((s) => s.awardNames);
  const awards = useStore((s) => s.awards);

  const awardsByName = useMemo(() => {
    const map: Record<string, number> = {};
    awards.forEach((a) => { map[a.awardNameId] = (map[a.awardNameId] ?? 0) + 1; });
    return map;
  }, [awards]);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AwardName | null>(null);
  const [awardNameToDelete, setAwardNameToDelete] = useState<AwardName | null>(null);
  const [draft, setDraft] = useState<Omit<AwardName, "id">>(empty());

  // An award name is "locked" (can't change subcategories/hasSections) if it
  // already has at least one award attached to it.
  const isLocked = editing ? (awardsByName[editing.id] ?? 0) > 0 : false;

  function startCreate() {
    setEditing(null);
    setDraft(empty());
    setOpen(true);
  }
  function startEdit(c: AwardName) {
    setEditing(c);
    setDraft({
      name: c.name,
      description: c.description,
      color: c.color ?? "#c9a84c",
      subcategories: c.subcategories ?? [],
      hasSections: c.hasSections ?? false,
    });
    setOpen(true);
  }
  function save() {
    if (!draft.name.trim()) return;
    if (editing) awardNameActions.update(editing.id, draft);
    else awardNameActions.create(draft);
    setOpen(false);
  }

  return (
    <div className="px-8 py-10 max-w-5xl">
      <div className="flex items-end justify-between mb-8 gap-4">
        <div>
          <h1 className="font-display text-4xl">Award Names</h1>
          <p className="mt-2 text-muted-foreground">Manage the master list of Award Names (e.g., Arts Fest 2026, Sports Day).</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={startCreate}><Plus className="h-4 w-4" /> New award name</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit award name" : "New award name"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. CCA 2026" />
              </div>
              <div className="space-y-1.5">
                <Label>Description</Label>
                <Textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} rows={2} />
              </div>
              <div className="space-y-1.5">
                <Label>Accent colour</Label>
                <div className="flex items-center gap-3">
                  <input type="color" value={draft.color ?? "#c9a84c"} onChange={(e) => setDraft({ ...draft, color: e.target.value })} className="h-10 w-16 rounded-md border border-input cursor-pointer bg-transparent" />
                  <Input value={draft.color ?? ""} onChange={(e) => setDraft({ ...draft, color: e.target.value })} className="flex-1" />
                </div>
              </div>

              {/* Subcategories chip input */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Label>Sub-categories</Label>
                  {isLocked && (
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
                      <LockKey className="h-3 w-3" /> Locked - awards exist
                    </span>
                  )}
                </div>
                <SubcategoryChipInput
                  value={draft.subcategories}
                  onChange={(v) => setDraft({ ...draft, subcategories: v })}
                  locked={isLocked}
                />
                <p className="text-xs text-muted-foreground">
                  {isLocked
                    ? "Sub-categories cannot be changed once awards have been added under this name."
                    : "Press Enter or comma after each sub-category (e.g. SA Writing, CC, Active)."}
                </p>
              </div>

              {/* Has Sections toggle */}
              <div className="flex items-start gap-3 p-3 rounded-lg border border-border bg-secondary/30">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                    <Stack className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-sm font-medium">Group winners by section?</span>
                    {isLocked && (
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
                        <LockKey className="h-3 w-3" /> Locked
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    If ON, each award entry will have a section field (Sprouts → LP → Primary → Middle → Secondary → Senior Secondary). Winners are grouped by section on the public page.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => !isLocked && setDraft({ ...draft, hasSections: !draft.hasSections })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0 mt-0.5 ${draft.hasSections ? "bg-primary" : "bg-secondary border border-border"} ${isLocked ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                >
                  <span className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${draft.hasSections ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={save}>{editing ? "Save changes" : "Create"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {awardNames.map((c) => {
          const count = awardsByName[c.id] ?? 0;
          return (
            <div key={c.id} className="p-5 rounded-xl border border-border bg-card">
              <div className="flex items-start gap-3">
                <span className="h-10 w-10 rounded-md shrink-0" style={{ background: c.color ?? "var(--gold)" }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display text-2xl truncate">{c.name}</h3>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">{count} award{count !== 1 ? "s" : ""}</span>
                    {c.hasSections && (
                      <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-200">
                        <Stack className="h-3 w-3" /> Sections
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{c.description}</p>
                  {c.subcategories && c.subcategories.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {c.subcategories.map((sub) => (
                        <span key={sub} className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                          <Tag className="h-2.5 w-2.5" />{sub}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => startEdit(c)}><PencilSimple className="h-3.5 w-3.5" /> Edit</Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={() => setAwardNameToDelete(c)}
                >
                  <Trash className="h-3.5 w-3.5" /> Delete
                </Button>
              </div>
            </div>
          );
        })}
        {awardNames.length === 0 && (
          <p className="col-span-full text-center text-muted-foreground py-16">No award names yet. Create one to start.</p>
        )}
      </div>

      <DeleteConfirmDialog
        open={!!awardNameToDelete}
        onOpenChange={(isOpen) => !isOpen && setAwardNameToDelete(null)}
        title="Delete Award Name"
        description={
          awardNameToDelete ? (
            <>
              Delete <strong className="text-foreground">"{awardNameToDelete.name}"</strong>? Awards under this category will lose their tag.
            </>
          ) : null
        }
        onConfirm={async () => {
          if (awardNameToDelete) {
            await awardNameActions.remove(awardNameToDelete.id);
            setAwardNameToDelete(null);
          }
        }}
      />
    </div>
  );
}