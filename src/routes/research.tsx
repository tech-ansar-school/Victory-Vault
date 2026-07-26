import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { BookOpen, DownloadSimple, Plus, FileText } from "@phosphor-icons/react";
import { useStore, paperActions, SUBJECTS, readFileAsDataUrl, useIsLoading } from "@/lib/store";
import { RowSkeletonStack } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { sendMail } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/research")({
  component: ResearchPage,
  head: () => ({
    meta: [
      { title: "Research — Victory" },
      { name: "description", content: "Approved faculty research, filterable by subject." },
    ],
  }),
});

function ResearchPage() {
  const papers = useStore((s) => s.papers);
  const loading = useIsLoading();
  const approved = useMemo(() => papers.filter((p) => p.status === "approved"), [papers]);
  const subjects = useMemo(() => ["All", ...Array.from(new Set(approved.map((p) => p.subject)))], [approved]);
  const [subject, setSubject] = useState<string>("All");
  const filtered = useMemo(() => approved.filter((p) => subject === "All" || p.subject === subject), [subject, approved]);

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ title: "", author: "", authorEmail: "", subject: "Mathematics", abstract: "", fileUrl: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleUpload() {
    if (!draft.title || !draft.author || !draft.authorEmail || !draft.abstract || !draft.fileUrl) {
      toast.error("Please fill in all fields and attach a PDF.");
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

      await sendMail({
        to: draft.authorEmail,
        subject: "Research Upload Successful",
        body: `Dear ${draft.author},\n\nYour research paper "${draft.title}" has been successfully uploaded and is pending review.\nWe will notify you once the status is updated.`,
      });

      toast.success("Research uploaded successfully. You will be notified via email upon review.");
      setOpen(false);
      setDraft({ title: "", author: "", authorEmail: "", subject: "Mathematics", abstract: "", fileUrl: "" });
    } catch (err) {
      toast.error("Failed to upload research.");
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <header className="mb-12 flex flex-col md:flex-row md:items-start justify-between gap-6">
        <div className="max-w-3xl">
          <h1 className="font-display text-5xl md:text-6xl text-foreground flex items-center gap-3">
            <BookOpen className="h-10 w-10" style={{ color: "var(--gold-deep)" }} />
            Research
          </h1>
          <p className="mt-5 text-lg text-muted-foreground">Faculty research, peer-reviewed and openly published.</p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="shrink-0"><Plus className="h-4 w-4" /> Upload Research</Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>Upload Research</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>Title</Label>
                <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Enter paper title" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Author Name</Label>
                  <Input value={draft.author} onChange={(e) => setDraft({ ...draft, author: e.target.value })} placeholder="Full name" />
                </div>
                <div className="space-y-1.5">
                  <Label>Email</Label>
                  <Input type="email" value={draft.authorEmail} onChange={(e) => setDraft({ ...draft, authorEmail: e.target.value })} placeholder="For status updates" />
                </div>
              </div>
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
                <Label>Abstract / Description</Label>
                <Textarea value={draft.abstract} onChange={(e) => setDraft({ ...draft, abstract: e.target.value })} rows={4} placeholder="Brief description of the research" />
              </div>
              <div className="space-y-1.5">
                <Label>PDF File</Label>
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
                {draft.fileUrl && <p className="text-xs text-muted-foreground mt-2 inline-flex items-center gap-1"><FileText className="h-3 w-3" /> PDF attached</p>}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleUpload} disabled={isSubmitting}>{isSubmitting ? "Uploading..." : "Submit"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </header>

      <div className="mb-8 flex flex-wrap gap-2">
        {subjects.map((s) => (
          <button
            key={s}
            onClick={() => setSubject(s)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${subject === s ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/70"}`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="space-y-5">
        {loading ? (
          <RowSkeletonStack count={4} />
        ) : (
          <>
            {filtered.map((p) => (
              <article key={p.id} className="p-7 rounded-xl border border-border bg-card hover:border-accent transition-colors">
                <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3">
                  <span className="px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">{p.subject}</span>
                  <span>{new Date(p.date).toLocaleDateString("en-GB", { dateStyle: "long" })}</span>
                </div>
                <h2 className="font-display text-3xl text-foreground">{p.title}</h2>
                <p className="text-sm mt-1.5 text-muted-foreground">by <span className="text-foreground font-medium">{p.author}</span></p>
                <p className="mt-4 text-foreground/80 leading-relaxed">{p.abstract}</p>
                {p.fileUrl && (
                  <a href={p.fileUrl} download className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium border border-border hover:bg-secondary transition-colors">
                    <DownloadSimple className="h-4 w-4" /> Download PDF
                  </a>
                )}
              </article>
            ))}
            {filtered.length === 0 && (
              <p className="text-center text-muted-foreground py-16">No papers published yet.</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}