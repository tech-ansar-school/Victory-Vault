import { createFileRoute, Link } from "@tanstack/react-router";
import { uploadMedia } from "@/lib/storage";
import { useMemo, useState } from "react";
import { BookOpen, DownloadSimple, Plus, FileText, ArrowRight } from "@phosphor-icons/react";
import { useStore, paperActions, SUBJECTS, useIsLoading } from "@/lib/store";
import { RowSkeletonStack } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RichTextEditor, RichTextRenderer } from "@/components/ui/rich-text-editor";
import { toast } from "sonner";
import { usePagination } from "@/hooks/use-pagination";
import { PaginationControls } from "@/components/ui/pagination-controls";

export const Route = createFileRoute("/research")({
  component: ResearchPage,
  head: () => ({
    meta: [
      { title: "Research - Victory" },
      { name: "description", content: "Approved faculty research, filterable by subject." },
    ],
  }),
});

function ResearchPage() {
  const papers = useStore((s) => s.papers);
  const loading = useIsLoading();
  const approved = useMemo(() => papers.filter((p) => p.status === "approved"), [papers]);
  const subjects = useMemo(
    () => ["All", ...Array.from(new Set(approved.map((p) => p.subject)))],
    [approved],
  );
  const [subject, setSubject] = useState<string>("All");
  const filtered = useMemo(
    () => approved.filter((p) => subject === "All" || p.subject === subject),
    [subject, approved],
  );

  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedPapers,
    setCurrentPage,
    resetPage,
  } = usePagination({
    items: filtered,
    initialPageSize: 8,
  });

  const handleSubjectChange = (newSubject: string) => {
    setSubject(newSubject);
    resetPage();
  };

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({
    title: "",
    author: "",
    authorEmail: "",
    subject: "Mathematics",
    abstract: "",
    fileUrl: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleUpload() {
    if (!draft.title || !draft.author || !draft.authorEmail || !draft.abstract || !draft.fileUrl) {
      toast.error("Please fill in all fields, provide description, and attach a PDF.");
      return;
    }

    setIsSubmitting(true);
    try {
      await paperActions.create({
        title: draft.title,
        author: draft.author,
        authorEmail: draft.authorEmail,
        subject: draft.subject,
        abstract: draft.abstract,
        fileUrl: draft.fileUrl,
        status: "pending",
        date: new Date().toISOString().slice(0, 10),
      });

      toast.success("Research submitted successfully. It will appear once an admin approves it.");
      setOpen(false);
      setDraft({
        title: "",
        author: "",
        authorEmail: "",
        subject: "Mathematics",
        abstract: "",
        fileUrl: "",
      });
    } catch (err) {
      toast.error("Failed to upload research.");
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
      <header className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="max-w-3xl">
          <h1 className="font-display text-4xl sm:text-6xl font-extrabold text-foreground flex items-center gap-3">
            <BookOpen className="h-10 w-10 text-primary shrink-0" />
            Research Library
          </h1>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
            Faculty research publications, peer-reviewed articles, and open research papers across
            all divisions.
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="shrink-0 rounded-xl font-bold px-5 py-2.5 shadow-md">
              <Plus className="h-4 w-4" /> Upload Research
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display text-2xl font-bold">
                Upload Research Submission
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label className="font-bold">Paper Title</Label>
                <Input
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="Enter paper title"
                  className="rounded-xl"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="font-bold">Author Name</Label>
                  <Input
                    value={draft.author}
                    onChange={(e) => setDraft({ ...draft, author: e.target.value })}
                    placeholder="Full name e.g. Dr. Sunita Iyer"
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="font-bold">Author Email</Label>
                  <Input
                    type="email"
                    value={draft.authorEmail}
                    onChange={(e) => setDraft({ ...draft, authorEmail: e.target.value })}
                    placeholder="For approval notifications"
                    className="rounded-xl"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="font-bold">Subject Category</Label>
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

              {/* Rich Text Description Field */}
              <div className="space-y-1.5">
                <Label className="font-bold flex items-center justify-between">
                  <span>Abstract & Research Description (Rich Text)</span>
                  <span className="text-xs font-normal text-muted-foreground">
                    Markdown formatting supported
                  </span>
                </Label>
                <RichTextEditor
                  value={draft.abstract}
                  onChange={(val) => setDraft({ ...draft, abstract: val })}
                  placeholder="Enter abstract or full paper description. Supports headings, bold/italic, lists, quotes..."
                />
              </div>

              <div className="space-y-1.5">
                <Label className="font-bold">Attached PDF Document</Label>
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
                      const url = await uploadMedia(f, "submissions", f.name, "application/pdf");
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
                  className="block w-full text-sm file:mr-3 file:rounded-xl file:border file:border-input file:bg-secondary file:px-4 file:py-2 file:text-sm file:font-semibold hover:file:bg-secondary/80"
                />
                {draft.fileUrl && (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-2 inline-flex items-center gap-1">
                    <FileText className="h-4 w-4" /> PDF Document attached successfully
                  </p>
                )}
              </div>
            </div>
            <DialogFooter className="pt-4 border-t border-border mt-4">
              <Button
                variant="outline"
                onClick={() => setOpen(false)}
                className="rounded-xl font-semibold"
              >
                Cancel
              </Button>
              <Button
                onClick={handleUpload}
                disabled={isSubmitting}
                className="rounded-xl font-bold px-6"
              >
                {isSubmitting ? "Uploading..." : "Submit for Review"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </header>

      {/* Subject Filter Pills */}
      <div className="mb-8 flex flex-wrap gap-2">
        {subjects.map((s) => (
          <button
            key={s}
            onClick={() => handleSubjectChange(s)}
            className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all border ${
              subject === s
                ? "bg-primary text-primary-foreground border-primary shadow-sm scale-105"
                : "bg-card border-border text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Research Paper List */}
      <div className="space-y-6">
        {loading ? (
          <RowSkeletonStack count={4} />
        ) : (
          <>
            {paginatedPapers.map((p) => (
              <article
                key={p.id}
                className="p-6 sm:p-8 rounded-2xl border border-border bg-card hover:border-primary/50 transition-all duration-300 shadow-xs hover:shadow-md"
              >
                <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3 flex-wrap">
                  <span className="px-3 py-1 rounded-full bg-secondary text-secondary-foreground font-bold">
                    {p.subject}
                  </span>
                  <span>
                    {new Date(p.date).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>

                <Link to="/research/$paperId" params={{ paperId: p.id }} className="group block">
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-foreground group-hover:text-primary transition-colors">
                    {p.title}
                  </h2>
                </Link>

                <p className="text-xs sm:text-sm mt-1.5 text-muted-foreground font-medium">
                  by <span className="text-foreground font-bold">{p.author}</span>
                </p>

                {/* Abstract Preview */}
                <div className="mt-4 text-sm text-foreground/85 line-clamp-3">
                  <RichTextRenderer content={p.abstract} />
                </div>

                {/* Card Actions */}
                <div className="mt-6 pt-4 border-t border-border/60 flex items-center justify-between gap-3 flex-wrap">
                  <Link
                    to="/research/$paperId"
                    params={{ paperId: p.id }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs sm:text-sm font-bold hover:bg-primary/90 transition-colors shadow-sm"
                  >
                    Read Research & View Details <ArrowRight className="h-4 w-4" />
                  </Link>

                  {p.fileUrl && (
                    <a
                      href={p.fileUrl}
                      download={`${p.title.replace(/[^a-z0-9]/gi, "_")}.pdf`}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border border-border hover:bg-secondary transition-colors"
                    >
                      <DownloadSimple className="h-4 w-4" /> Download PDF
                    </a>
                  )}
                </div>
              </article>
            ))}

            {filtered.length === 0 && (
              <div className="text-center py-16 bg-card border border-border rounded-2xl p-6 max-w-lg mx-auto">
                <BookOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <h3 className="font-display text-xl font-bold text-foreground">
                  No Research Papers Found
                </h3>
                <p className="text-xs text-muted-foreground mt-1.5">
                  No published research papers match the selected subject category.
                </p>
              </div>
            )}

            {/* Pagination Controls */}
            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              itemLabel="research papers"
              variant="cards"
            />
          </>
        )}
      </div>
    </div>
  );
}
