import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Plus,
  PencilSimple,
  Trash,
  FileText,
  Check,
  X,
  Eye,
  DownloadSimple,
  Clock,
  CheckCircle,
  XCircle,
  BookOpen,
} from "@phosphor-icons/react";
import {
  useStore,
  paperActions,
  SUBJECTS,
  type Paper,
  type PaperStatus,
  readFileAsDataUrl,
} from "@/lib/store";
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
import { ImageUpload } from "@/components/admin/image-upload";
import { SmartImage } from "@/components/ui/smart-image";
import { RichTextEditor, RichTextRenderer } from "@/components/ui/rich-text-editor";
import { sendMail } from "@/lib/utils";
import { toast } from "sonner";
import { DeleteConfirmDialog } from "@/components/admin/delete-confirm-dialog";

export const Route = createFileRoute("/admin/research")({
  component: ResearchAdmin,
});

const today = () => new Date().toISOString().slice(0, 10);
const empty = (): Omit<Paper, "id"> => ({
  title: "",
  author: "",
  authorEmail: "",
  subject: "Mathematics",
  date: today(),
  abstract: "",
  status: "pending",
  fileUrl: "",
  coverUrl: "",
});

const STATUS_BADGES: Record<PaperStatus, { label: string; style: string; icon: any }> = {
  pending: {
    label: "Pending Review",
    style: "bg-primary/10 text-primary border border-primary/20",
    icon: Clock,
  },
  approved: {
    label: "Approved",
    style: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30",
    icon: CheckCircle,
  },
  rejected: {
    label: "Rejected",
    style: "bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/30",
    icon: XCircle,
  },
};

function ResearchAdmin() {
  const papers = useStore((s) => s.papers);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Paper | null>(null);
  const [paperToDelete, setPaperToDelete] = useState<Paper | null>(null);
  const [draft, setDraft] = useState<Omit<Paper, "id">>(empty());
  const [filter, setFilter] = useState<PaperStatus | "all">("all");

  // PDF Document Viewer Modal State for Admin Review
  const [previewPaper, setPreviewPaper] = useState<Paper | null>(null);

  function startCreate() {
    setEditing(null);
    setDraft(empty());
    setOpen(true);
  }

  function startEdit(p: Paper) {
    setEditing(p);
    setDraft({ ...p });
    setOpen(true);
  }

  function save() {
    if (!draft.title.trim() || !draft.author.trim()) {
      toast.error("Please enter paper title and author name.");
      return;
    }
    if (editing) paperActions.update(editing.id, draft);
    else paperActions.create(draft);
    setOpen(false);
    toast.success(editing ? "Paper updated successfully" : "Paper created successfully");
  }

  // Counts
  const pendingCount = papers.filter((p) => p.status === "pending").length;
  const approvedCount = papers.filter((p) => p.status === "approved").length;
  const rejectedCount = papers.filter((p) => p.status === "rejected").length;

  const filtered = papers.filter((p) => filter === "all" || p.status === filter);

  return (
    <div className="px-4 sm:px-8 py-8 max-w-7xl mx-auto space-y-8">
      {/* Header & Stats Dashboard */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-border">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-foreground flex items-center gap-3">
            <BookOpen className="h-8 w-8 text-primary shrink-0" /> Research Approvals & Submissions
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-muted-foreground">
            Review uploaded faculty research PDFs, read rich text abstracts, and approve or reject submissions.
          </p>
        </div>

        {/* Action Button */}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={startCreate} className="shrink-0 rounded-xl font-bold px-5 shadow-md">
              <Plus className="h-4 w-4" /> Add Research Paper
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display text-2xl font-bold">
                {editing ? "Edit Research Paper" : "New Research Paper Submission"}
              </DialogTitle>
            </DialogHeader>
            <div className="grid md:grid-cols-2 gap-5 pt-2">
              <ImageUpload
                value={draft.coverUrl ?? ""}
                onChange={(v) => setDraft({ ...draft, coverUrl: v })}
                label="Cover Image (optional)"
              />
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="font-bold">Paper Title</Label>
                  <Input
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    placeholder="Enter paper title"
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="font-bold">Author Name</Label>
                  <Input
                    value={draft.author}
                    onChange={(e) => setDraft({ ...draft, author: e.target.value })}
                    placeholder="e.g. Dr. Sunita Iyer"
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="font-bold">Author Email</Label>
                  <Input
                    type="email"
                    value={draft.authorEmail || ""}
                    onChange={(e) => setDraft({ ...draft, authorEmail: e.target.value })}
                    placeholder="For approval notifications"
                    className="rounded-xl"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="font-bold">Subject</Label>
                    <select
                      value={draft.subject}
                      onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                      className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/50"
                    >
                      {SUBJECTS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="font-bold">Submission Date</Label>
                    <Input
                      type="date"
                      value={draft.date}
                      onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                      className="rounded-xl"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="font-bold">Approval Status</Label>
                  <select
                    value={draft.status}
                    onChange={(e) => setDraft({ ...draft, status: e.target.value as PaperStatus })}
                    className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    <option value="pending">⏳ Pending Review</option>
                    <option value="approved">✅ Approved</option>
                    <option value="rejected">❌ Rejected</option>
                  </select>
                </div>
              </div>

              {/* Rich Text Description Field */}
              <div className="md:col-span-2 space-y-1.5">
                <Label className="font-bold flex items-center justify-between">
                  <span>Abstract & Research Description (Rich Text)</span>
                  <span className="text-xs font-normal text-muted-foreground">Markdown supported</span>
                </Label>
                <RichTextEditor
                  value={draft.abstract}
                  onChange={(v) => setDraft({ ...draft, abstract: v })}
                  placeholder="Enter abstract or full paper description..."
                />
              </div>

              {/* PDF Document Upload & Admin File Visibility */}
              <div className="md:col-span-2 space-y-1.5">
                <Label className="font-bold">PDF Document File</Label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await readFileAsDataUrl(f);
                    setDraft({ ...draft, fileUrl: url });
                  }}
                  className="block w-full text-sm file:mr-3 file:rounded-xl file:border file:border-input file:bg-secondary file:px-4 file:py-2 file:text-sm file:font-semibold hover:file:bg-secondary/80"
                />
                {draft.fileUrl && (
                  <div className="mt-2 p-3 rounded-xl bg-secondary/50 border border-border flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                      <FileText className="h-4 w-4" /> PDF Attached & Ready for Admin Inspection
                    </span>
                    <a
                      href={draft.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                    >
                      <Eye className="h-3.5 w-3.5" /> View PDF
                    </a>
                  </div>
                )}
              </div>
            </div>
            <DialogFooter className="pt-4 border-t border-border mt-4">
              <Button variant="outline" onClick={() => setOpen(false)} className="rounded-xl font-semibold">
                Cancel
              </Button>
              <Button onClick={save} className="rounded-xl font-bold px-6">
                {editing ? "Save Changes" : "Create Paper"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl border border-border bg-card">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Papers</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-foreground mt-1">{papers.length}</p>
        </div>
        <div className="p-4 rounded-2xl border border-primary/20 bg-primary/5">
          <p className="text-xs font-semibold text-primary uppercase tracking-wider flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> Pending Review
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold text-primary mt-1">{pendingCount}</p>
        </div>
        <div className="p-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5">
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1">
            <CheckCircle className="h-3.5 w-3.5" /> Approved
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">{approvedCount}</p>
        </div>
        <div className="p-4 rounded-2xl border border-red-500/30 bg-red-500/5">
          <p className="text-xs font-semibold text-red-600 dark:text-red-400 uppercase tracking-wider flex items-center gap-1">
            <XCircle className="h-3.5 w-3.5" /> Rejected
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold text-red-600 dark:text-red-400 mt-1">{rejectedCount}</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
        {[
          { key: "all", label: `All Papers (${papers.length})` },
          { key: "pending", label: `Pending Review (${pendingCount})` },
          { key: "approved", label: `Approved (${approvedCount})` },
          { key: "rejected", label: `Rejected (${rejectedCount})` },
        ].map((item) => (
          <button
            key={item.key}
            onClick={() => setFilter(item.key as any)}
            className={`shrink-0 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all border ${
              filter === item.key
                ? "bg-primary text-primary-foreground border-primary shadow-sm scale-105"
                : "bg-card border-border text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Papers Management List */}
      <div className="space-y-4">
        {filtered.map((p) => {
          const badge = STATUS_BADGES[p.status];
          const BadgeIcon = badge.icon;
          const isPending = p.status === "pending";

          return (
            <article
              key={p.id}
              className={`p-5 sm:p-6 rounded-2xl border transition-all duration-300 ${
                isPending
                  ? "border-primary/40 bg-primary/5 shadow-xs"
                  : "border-border bg-card shadow-xs hover:border-primary/40"
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                {/* Left: Paper info & cover */}
                <div className="flex items-start gap-4 min-w-0 flex-1">
                  <div className="h-20 w-20 shrink-0 rounded-xl overflow-hidden bg-slate-900 border border-border relative flex items-center justify-center">
                    {p.coverUrl ? (
                      <SmartImage
                        src={p.coverUrl}
                        alt={p.title}
                        fallbackName={p.title}
                        fallbackType="card"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <FileText className="h-8 w-8 text-primary" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1.5">
                      <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1 ${badge.style}`}>
                        <BadgeIcon className="h-3 w-3" /> {badge.label}
                      </span>
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-secondary text-secondary-foreground font-bold">
                        {p.subject}
                      </span>
                      <span className="text-xs text-muted-foreground font-medium">{p.date}</span>
                    </div>

                    <Link
                      to="/research/$paperId"
                      params={{ paperId: p.id }}
                      className="group"
                    >
                      <h3 className="font-display text-lg sm:text-xl font-bold text-foreground group-hover:text-primary transition-colors">
                        {p.title}
                      </h3>
                    </Link>

                    <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                      by <span className="text-foreground font-bold">{p.author}</span>
                      {p.authorEmail ? <span className="text-muted-foreground font-normal"> ({p.authorEmail})</span> : null}
                    </p>

                    {/* Rich Abstract Snippet */}
                    <div className="text-xs text-foreground/80 mt-2 line-clamp-2">
                      <RichTextRenderer content={p.abstract} />
                    </div>
                  </div>
                </div>

                {/* Right: Approval & Admin Inspection Actions */}
                <div className="flex items-center gap-2 flex-wrap shrink-0 lg:self-center border-t lg:border-t-0 border-border/60 pt-3 lg:pt-0">
                  {/* File Inspection / PDF Preview Button for Admin */}
                  {p.fileUrl ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPreviewPaper(p)}
                      className="rounded-xl text-xs font-bold border-blue-500/40 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10"
                    >
                      <Eye className="h-4 w-4" /> Preview PDF
                    </Button>
                  ) : (
                    <span className="text-xs text-muted-foreground italic px-2">No File Attached</span>
                  )}

                  {/* Approval Actions */}
                  {p.status !== "approved" && (
                    <Button
                      size="sm"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm"
                      onClick={async () => {
                        await paperActions.update(p.id, { status: "approved" });
                        if (p.authorEmail) {
                          await sendMail({
                            to: p.authorEmail,
                            subject: "Research Paper Approved — Victory Vault",
                            body: `Dear ${p.author},\n\nYour research paper "${p.title}" has been approved by the editorial admin team and published on the research showcase.`,
                          });
                        }
                        toast.success(`"${p.title}" approved successfully`);
                      }}
                      title="Approve Paper"
                    >
                      <Check className="h-4 w-4" /> Approve
                    </Button>
                  )}

                  {p.status !== "rejected" && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-red-500/40 text-red-600 dark:text-red-400 hover:bg-red-500/10 rounded-xl text-xs font-bold"
                      onClick={async () => {
                        await paperActions.update(p.id, { status: "rejected" });
                        if (p.authorEmail) {
                          await sendMail({
                            to: p.authorEmail,
                            subject: "Research Paper Status Update — Victory Vault",
                            body: `Dear ${p.author},\n\nThank you for submitting "${p.title}". After review, your paper status has been updated to rejected.`,
                          });
                        }
                        toast.success(`"${p.title}" rejected`);
                      }}
                      title="Reject Paper"
                    >
                      <X className="h-4 w-4" /> Reject
                    </Button>
                  )}

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => startEdit(p)}
                    className="rounded-xl text-muted-foreground hover:text-foreground"
                    title="Edit Paper"
                  >
                    <PencilSimple className="h-4 w-4" />
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setPaperToDelete(p)}
                    className="rounded-xl text-red-500 hover:text-red-600 hover:bg-red-500/10"
                    title="Delete Paper"
                  >
                    <Trash className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </article>
          );
        })}

        {filtered.length === 0 && (
          <div className="text-center py-16 bg-card border border-border rounded-2xl p-6">
            <BookOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <h3 className="font-display text-xl font-bold text-foreground">No Research Papers</h3>
            <p className="text-xs text-muted-foreground mt-1.5">No research submissions match the active filter status.</p>
          </div>
        )}
      </div>

      {/* PDF Document Inspection Modal for Admins */}
      {previewPaper && (
        <Dialog open={Boolean(previewPaper)} onOpenChange={() => setPreviewPaper(null)}>
          <DialogContent className="max-w-4xl max-h-[95vh] flex flex-col p-6">
            <DialogHeader className="flex flex-row items-center justify-between pb-4 border-b border-border">
              <div>
                <DialogTitle className="font-display text-2xl font-bold text-foreground">
                  Admin Document Review: {previewPaper.title}
                </DialogTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  Authored by <span className="text-foreground font-bold">{previewPaper.author}</span> ({previewPaper.subject})
                </p>
              </div>
            </DialogHeader>

            <div className="flex-1 py-4 min-h-[500px]">
              {previewPaper.fileUrl ? (
                <iframe
                  src={previewPaper.fileUrl}
                  title={previewPaper.title}
                  className="w-full h-[550px] border border-border rounded-xl bg-slate-900"
                />
              ) : (
                <div className="h-full flex items-center justify-center p-12 text-center">
                  <p className="text-sm text-muted-foreground italic">No PDF file attached to this paper.</p>
                </div>
              )}
            </div>

            <DialogFooter className="pt-4 border-t border-border flex items-center justify-between gap-3 flex-wrap">
              {previewPaper.fileUrl && (
                <a
                  href={previewPaper.fileUrl}
                  download={`${previewPaper.title.replace(/[^a-z0-9]/gi, "_")}.pdf`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border border-border hover:bg-secondary"
                >
                  <DownloadSimple className="h-4 w-4" /> Download PDF File
                </a>
              )}
              <div className="flex items-center gap-2">
                {previewPaper.status !== "approved" && (
                  <Button
                    className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs"
                    onClick={async () => {
                      await paperActions.update(previewPaper.id, { status: "approved" });
                      toast.success("Paper approved");
                      setPreviewPaper(null);
                    }}
                  >
                    <Check className="h-4 w-4" /> Approve Submission
                  </Button>
                )}
                {previewPaper.status !== "rejected" && (
                  <Button
                    variant="outline"
                    className="border-red-500/40 text-red-600 dark:text-red-400 hover:bg-red-500/10 rounded-xl font-bold text-xs"
                    onClick={async () => {
                      await paperActions.update(previewPaper.id, { status: "rejected" });
                      toast.success("Paper rejected");
                      setPreviewPaper(null);
                    }}
                  >
                    <X className="h-4 w-4" /> Reject Submission
                  </Button>
                )}
                <Button variant="secondary" onClick={() => setPreviewPaper(null)} className="rounded-xl font-bold text-xs">
                  Close Preview
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      <DeleteConfirmDialog
        open={!!paperToDelete}
        onOpenChange={(isOpen) => !isOpen && setPaperToDelete(null)}
        title="Delete Paper"
        description={
          paperToDelete ? (
            <>
              Permanently delete <strong className="text-foreground">"{paperToDelete.title}"</strong> by {paperToDelete.author}?
            </>
          ) : null
        }
        onConfirm={async () => {
          if (paperToDelete) {
            await paperActions.remove(paperToDelete.id);
            toast.success("Paper deleted successfully");
            setPaperToDelete(null);
          }
        }}
      />
    </div>
  );
}