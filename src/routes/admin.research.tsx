import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, PencilSimple, Trash, FileText, Check, X } from "@phosphor-icons/react";
import {
  useStore, paperActions, SUBJECTS, type Paper, type PaperStatus,
} from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { ImageUpload } from "@/components/admin/image-upload";
import { SmartImage } from "@/components/ui/smart-image";
import { readFileAsDataUrl } from "@/lib/store";
import { sendMail } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/research")({
  component: ResearchAdmin,
});

const today = () => new Date().toISOString().slice(0, 10);
const empty = (): Omit<Paper, "id"> => ({
  title: "", author: "", subject: "Mathematics", date: today(),
  abstract: "", status: "pending", fileUrl: "", coverUrl: "",
});

const STATUS_STYLES: Record<PaperStatus, string> = {
  pending:  "bg-secondary text-secondary-foreground",
  approved: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200",
  rejected: "bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-200",
};

function ResearchAdmin() {
  const papers = useStore((s) => s.papers);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Paper | null>(null);
  const [draft, setDraft] = useState<Omit<Paper, "id">>(empty());
  const [filter, setFilter] = useState<PaperStatus | "all">("all");

  function startCreate() { setEditing(null); setDraft(empty()); setOpen(true); }
  function startEdit(p: Paper) { setEditing(p); setDraft({ ...p }); setOpen(true); }
  function save() {
    if (!draft.title.trim() || !draft.author.trim()) return;
    if (editing) paperActions.update(editing.id, draft);
    else paperActions.create(draft);
    setOpen(false);
  }

  const filtered = papers.filter((p) => filter === "all" || p.status === filter);

  return (
    <div className="px-8 py-10 max-w-6xl">
      <div className="flex items-end justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-4xl">Research</h1>
          <p className="mt-2 text-muted-foreground">Review submissions, attach a PDF placeholder, publish.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={startCreate}><Plus className="h-4 w-4" /> New paper</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit paper" : "New paper"}</DialogTitle>
            </DialogHeader>
            <div className="grid md:grid-cols-2 gap-5">
              <ImageUpload value={draft.coverUrl ?? ""} onChange={(v) => setDraft({ ...draft, coverUrl: v })} label="Cover image (optional)" />
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label>Title</Label>
                  <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Author</Label>
                  <Input value={draft.author} onChange={(e) => setDraft({ ...draft, author: e.target.value })} placeholder="e.g. Dr. Sunita Iyer" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Subject</Label>
                    <select
                      value={draft.subject}
                      onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                      className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                    >
                      {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Date</Label>
                    <Input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <select
                    value={draft.status}
                    onChange={(e) => setDraft({ ...draft, status: e.target.value as PaperStatus })}
                    className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                  >
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>
              <div className="md:col-span-2 space-y-1.5">
                <Label>Abstract</Label>
                <Textarea value={draft.abstract} onChange={(e) => setDraft({ ...draft, abstract: e.target.value })} rows={4} />
              </div>
              <div className="md:col-span-2 space-y-1.5">
                <Label>PDF file (placeholder)</Label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await readFileAsDataUrl(f);
                    setDraft({ ...draft, fileUrl: url });
                  }}
                  className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-input file:bg-secondary file:px-3 file:py-1.5 file:text-sm file:font-medium hover:file:bg-secondary/80"
                />
                {draft.fileUrl && <p className="text-xs text-muted-foreground inline-flex items-center gap-1"><FileText className="h-3 w-3" /> File attached</p>}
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
        {(["all", "pending", "approved", "rejected"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize ${filter === f ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map((p) => (
          <article key={p.id} className="p-5 rounded-xl border border-border bg-card flex gap-4 items-start">
            <div className="h-20 w-20 shrink-0 rounded-md overflow-hidden bg-muted">
              {p.coverUrl ? <SmartImage src={p.coverUrl} alt={p.title} fallbackName={p.title} fallbackType="card" className="w-full h-full object-cover" /> : <FileText className="h-7 w-7 m-auto mt-6 text-muted-foreground" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_STYLES[p.status]}`}>{p.status}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">{p.subject}</span>
                <span className="text-xs text-muted-foreground">{p.date}</span>
              </div>
              <h3 className="font-display text-xl">{p.title}</h3>
              <p className="text-sm text-muted-foreground">by {p.author}</p>
              <p className="text-sm mt-1.5 text-foreground/80 line-clamp-2">{p.abstract}</p>
            </div>
            <div className="flex flex-col gap-1 shrink-0">
              {p.status !== "approved" && (
                <Button variant="ghost" size="sm" onClick={async () => {
                  await paperActions.update(p.id, { status: "approved" });
                  if (p.authorEmail) {
                    await sendMail({
                      to: p.authorEmail,
                      subject: "Research Paper Approved",
                      body: `Dear ${p.author},\n\nYour research paper "${p.title}" has been approved and published.`
                    });
                  }
                  toast.success("Paper approved");
                }} title="Approve">
                  <Check className="h-3.5 w-3.5" />
                </Button>
              )}
              {p.status !== "rejected" && (
                <Button variant="ghost" size="sm" onClick={async () => {
                  await paperActions.update(p.id, { status: "rejected" });
                  if (p.authorEmail) {
                    await sendMail({
                      to: p.authorEmail,
                      subject: "Research Paper Rejected",
                      body: `Dear ${p.author},\n\nUnfortunately, your research paper "${p.title}" has been rejected after review.`
                    });
                  }
                  toast.success("Paper rejected");
                }} title="Reject">
                  <X className="h-3.5 w-3.5" />
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={() => startEdit(p)}><PencilSimple className="h-3.5 w-3.5" /></Button>
              <Button variant="ghost" size="sm" onClick={() => { if (confirm(`Delete "${p.title}"?`)) paperActions.remove(p.id); }}>
                <Trash className="h-3.5 w-3.5" />
              </Button>
            </div>
          </article>
        ))}
        {filtered.length === 0 && <p className="text-center text-muted-foreground py-16">No papers in this view.</p>}
      </div>
    </div>
  );
}