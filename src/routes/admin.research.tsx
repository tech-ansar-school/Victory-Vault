import { createFileRoute } from "@tanstack/react-router";
import { uploadMedia } from "@/lib/storage";
import { toast } from "sonner";
import { useState, useMemo } from "react";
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
  MagnifyingGlass,
} from "@phosphor-icons/react";
import {
  useStore,
  paperActions,
  SUBJECTS,
  type Paper,
  type PaperStatus,
  useIsLoading,
} from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableRowSkeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ImageUpload } from "@/components/admin/image-upload";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { DeleteConfirmDialog } from "@/components/admin/delete-confirm-dialog";
import { PdfViewer } from "@/components/admin/pdf-viewer";
import { usePagination } from "@/hooks/use-pagination";
import { PaginationControls } from "@/components/ui/pagination-controls";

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
  const loading = useIsLoading();

  const [searchQuery, setSearchQuery] = useState("");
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

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return papers.filter((p) => {
      const matchesFilter = filter === "all" || p.status === filter;
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q) ||
        (p.authorEmail && p.authorEmail.toLowerCase().includes(q)) ||
        p.subject.toLowerCase().includes(q);

      return matchesFilter && matchesSearch;
    });
  }, [papers, filter, searchQuery]);

  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedPapers,
    setCurrentPage,
    setPageSize,
    resetPage,
  } = usePagination({
    items: filtered,
    initialPageSize: 10,
  });

  const handleFilterChange = (f: PaperStatus | "all") => {
    setFilter(f);
    resetPage();
  };

  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    resetPage();
  };

  return (
    <div className="px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 lg:py-10 max-w-6xl w-full mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold">Research</h1>
          <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-muted-foreground">
            Manage faculty research papers, reviews, and publication approvals.
          </p>
        </div>

        {/* Action Button & Create/Edit Modal */}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={startCreate}>
              <Plus className="h-4 w-4 mr-2" /> New research paper
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit research paper" : "New research paper"}</DialogTitle>
            </DialogHeader>
            <div className="grid md:grid-cols-2 gap-5 pt-2">
              <ImageUpload
                value={draft.coverUrl ?? ""}
                onChange={(v) => setDraft({ ...draft, coverUrl: v })}
                label="Cover Image (optional)"
              />
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label>Paper Title</Label>
                  <Input
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    placeholder="Enter paper title"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Author Name</Label>
                  <Input
                    value={draft.author}
                    onChange={(e) => setDraft({ ...draft, author: e.target.value })}
                    placeholder="e.g. Dr. Sunita Iyer"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Author Email</Label>
                  <Input
                    type="email"
                    value={draft.authorEmail || ""}
                    onChange={(e) => setDraft({ ...draft, authorEmail: e.target.value })}
                    placeholder="For approval notifications"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Subject</Label>
                    <select
                      value={draft.subject}
                      onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                      className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                    >
                      {SUBJECTS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Submission Date</Label>
                    <Input
                      type="date"
                      value={draft.date}
                      onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Approval Status</Label>
                  <select
                    value={draft.status}
                    onChange={(e) => setDraft({ ...draft, status: e.target.value as PaperStatus })}
                    className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                  >
                    <option value="pending">Pending Review</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              {/* Rich Text Description Field */}
              <div className="md:col-span-2 space-y-1.5">
                <Label className="flex items-center justify-between">
                  <span>Abstract & Research Description</span>
                </Label>
                <RichTextEditor
                  value={draft.abstract}
                  onChange={(v) => setDraft({ ...draft, abstract: v })}
                  placeholder="Enter abstract or full paper description..."
                />
              </div>

              {/* PDF Document Upload & Admin File Visibility */}
              <div className="md:col-span-2 space-y-1.5">
                <Label>PDF Document File</Label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    if (f.size > 25 * 1024 * 1024) {
                      toast.error("PDF is too large (max 25 MB).");
                      e.target.value = "";
                      return;
                    }
                    const pending = toast.loading("Uploading PDF...");
                    try {
                      const url = await uploadMedia(f, "papers", f.name, "application/pdf");
                      setDraft((d) => ({ ...d, fileUrl: url }));
                      toast.success("PDF uploaded", { id: pending });
                    } catch (err) {
                      e.target.value = "";
                      toast.error(
                        `PDF upload failed: ${err instanceof Error ? err.message : "unknown error"}`,
                        { id: pending },
                      );
                    }
                  }}
                  className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-input file:bg-secondary file:px-4 file:py-2 file:text-sm file:font-medium hover:file:bg-secondary/80"
                />
                {draft.fileUrl && (
                  <div className="mt-2 p-3 rounded-lg bg-secondary/50 border border-border flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                      <FileText className="h-4 w-4" /> PDF Attached & Ready for Admin Inspection
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewPaper(draft as Paper)}
                      className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                    >
                      <Eye className="h-3.5 w-3.5" /> Preview PDF
                    </button>
                  </div>
                )}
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

      {/* Filter Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        <button
          onClick={() => handleFilterChange("all")}
          className={`px-3 py-1.5 rounded-full text-xs font-medium ${
            filter === "all"
              ? "bg-primary text-primary-foreground"
              : "bg-secondary text-secondary-foreground"
          }`}
        >
          All ({papers.length})
        </button>
        <button
          onClick={() => handleFilterChange("pending")}
          className={`px-3 py-1.5 rounded-full text-xs font-medium ${
            filter === "pending"
              ? "bg-primary text-primary-foreground"
              : "bg-secondary text-secondary-foreground"
          }`}
        >
          Pending ({pendingCount})
        </button>
        <button
          onClick={() => handleFilterChange("approved")}
          className={`px-3 py-1.5 rounded-full text-xs font-medium ${
            filter === "approved"
              ? "bg-primary text-primary-foreground"
              : "bg-secondary text-secondary-foreground"
          }`}
        >
          Approved ({approvedCount})
        </button>
        <button
          onClick={() => handleFilterChange("rejected")}
          className={`px-3 py-1.5 rounded-full text-xs font-medium ${
            filter === "rejected"
              ? "bg-primary text-primary-foreground"
              : "bg-secondary text-secondary-foreground"
          }`}
        >
          Rejected ({rejectedCount})
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative mb-6 max-w-sm">
        <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search papers by title, author, subject..."
          value={searchQuery}
          onChange={(e) => handleSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Clean Table Layout */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Paper Title</TableHead>
              <TableHead>Author</TableHead>
              <TableHead>Subject</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-center">Document</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && papers.length === 0 ? (
              <>
                <TableRowSkeleton columns={7} />
                <TableRowSkeleton columns={7} />
                <TableRowSkeleton columns={7} />
              </>
            ) : paginatedPapers.length > 0 ? (
              paginatedPapers.map((p) => {
                const badge = STATUS_BADGES[p.status] || STATUS_BADGES.pending;
                const Icon = badge.icon;
                return (
                  <TableRow key={p.id}>
                    <TableCell className="max-w-xs">
                      <div className="font-semibold text-foreground text-sm line-clamp-1">
                        {p.title}
                      </div>
                      {p.abstract && (
                        <div className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                          {p.abstract.replace(/[#*`_]/g, "")}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-foreground text-sm">{p.author}</div>
                      {p.authorEmail && (
                        <div className="text-xs text-muted-foreground truncate max-w-[150px]">
                          {p.authorEmail}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="inline-block text-xs font-medium px-2 py-0.5 rounded bg-secondary text-secondary-foreground">
                        {p.subject}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full ${badge.style}`}
                      >
                        <Icon className="h-3 w-3" />
                        {badge.label}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {p.date}
                    </TableCell>
                    <TableCell className="text-center">
                      {p.fileUrl ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPreviewPaper(p)}
                          className="h-7 text-xs px-2.5 rounded-lg text-primary border-primary/30 hover:bg-primary/10"
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" /> Preview PDF
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {p.status === "pending" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-500/10"
                            onClick={async () => {
                              await paperActions.update(p.id, { status: "approved" });
                              toast.success("Paper approved");
                            }}
                            title="Approve"
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                        )}
                        {p.status !== "rejected" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-500/10"
                            onClick={async () => {
                              await paperActions.update(p.id, { status: "rejected" });
                              toast.success("Paper rejected");
                            }}
                            title="Reject"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => startEdit(p)}
                          title="Edit"
                        >
                          <PencilSimple className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => setPaperToDelete(p)}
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
                <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                  No research papers found.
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
          itemLabel="papers"
          variant="table"
        />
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
                  Authored by{" "}
                  <span className="text-foreground font-bold">{previewPaper.author}</span> (
                  {previewPaper.subject})
                </p>
              </div>
            </DialogHeader>

            <div className="flex-1 py-3 min-h-[520px]">
              <PdfViewer
                url={previewPaper.fileUrl || ""}
                title={previewPaper.title}
                height="h-[520px]"
              />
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
                {previewPaper.status === "pending" && (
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
                <Button
                  variant="secondary"
                  onClick={() => setPreviewPaper(null)}
                  className="rounded-xl font-bold text-xs"
                >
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
              Permanently delete{" "}
              <strong className="text-foreground">"{paperToDelete.title}"</strong> by{" "}
              {paperToDelete.author}?
            </>
          ) : null
        }
        onConfirm={async () => {
          if (paperToDelete) {
            await paperActions.remove(paperToDelete.id);
            toast.success("Paper deleted");
            setPaperToDelete(null);
          }
        }}
      />
    </div>
  );
}
