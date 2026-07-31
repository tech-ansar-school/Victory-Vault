import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { ArrowLeft, BookOpen, DownloadSimple, FileText, User, CalendarBlank, EnvelopeSimple } from "@phosphor-icons/react";
import { useStore, useIsLoading } from "@/lib/store";
import { RichTextRenderer } from "@/components/ui/rich-text-editor";
import { SmartImage } from "@/components/ui/smart-image";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/research/$paperId")({
  component: ResearchDetailPage,
  head: ({ params }) => ({
    meta: [
      { title: `Research Paper Details — Victory` },
      { name: "description", content: "Read faculty research abstract, details, and full document." },
    ],
  }),
});

function ResearchDetailPage() {
  const { paperId } = Route.useParams();
  const papers = useStore((s) => s.papers);
  const loading = useIsLoading();

  const paper = useMemo(() => papers.find((p) => p.id === paperId), [papers, paperId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-16 animate-pulse space-y-6">
        <div className="h-8 w-32 bg-secondary rounded-lg" />
        <div className="h-12 w-3/4 bg-secondary rounded-xl" />
        <div className="h-48 bg-secondary rounded-2xl" />
      </div>
    );
  }

  if (!paper) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-20 text-center">
        <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h1 className="font-display text-2xl font-bold text-foreground">Research Paper Not Found</h1>
        <p className="text-muted-foreground mt-2 text-sm">The research paper you are looking for does not exist or has been removed.</p>
        <Link to="/research" className="inline-flex items-center gap-2 mt-6 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-bold">
          <ArrowLeft className="h-4 w-4" /> Return to Research List
        </Link>
      </div>
    );
  }

  const formattedDate = new Date(paper.date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="min-h-screen bg-background pb-16">
      {/* Top Header & Breadcrumb */}
      <div className="border-b border-border/60 bg-secondary/20 py-4">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 flex items-center justify-between">
          <Link
            to="/research"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" /> Back to All Research
          </Link>
          <span className="px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-xs font-semibold">
            {paper.subject}
          </span>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 pt-8 space-y-8">
        {/* Paper Main Header Title */}
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
            <span className="inline-flex items-center gap-1.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 px-3 py-1 rounded-full font-bold">
              <BookOpen className="h-3.5 w-3.5" /> Peer-Reviewed Paper
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarBlank className="h-3.5 w-3.5" /> {formattedDate}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-foreground leading-[1.15] tracking-tight">
            {paper.title}
          </h1>

          {/* Author Metadata Card */}
          <div className="p-4 rounded-2xl bg-card border border-border flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold text-lg border border-amber-500/30">
                {paper.author.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Authored by</p>
                <p className="text-sm sm:text-base font-extrabold text-foreground">{paper.author}</p>
              </div>
            </div>

            {paper.authorEmail && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-secondary/50 px-3 py-1.5 rounded-lg border border-border">
                <EnvelopeSimple className="h-4 w-4" />
                <span>{paper.authorEmail}</span>
              </div>
            )}
          </div>
        </div>

        {/* Cover Image Banner (if available) */}
        {paper.coverUrl && (
          <div className="w-full max-h-[360px] rounded-2xl overflow-hidden border border-border bg-slate-950">
            <SmartImage
              src={paper.coverUrl}
              alt={paper.title}
              fallbackName={paper.title}
              fallbackType="card"
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Rich Abstract & Detailed Description Section */}
        <section className="p-6 sm:p-8 rounded-2xl border border-border bg-card shadow-sm space-y-4">
          <div className="border-b border-border pb-3">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
              <FileText className="h-5 w-5 text-amber-500" /> Abstract & Research Details
            </h2>
          </div>
          <div className="prose dark:prose-invert max-w-none pt-2">
            <RichTextRenderer content={paper.abstract} />
          </div>
        </section>

        {/* Embedded PDF Viewer & Download Bar */}
        {paper.fileUrl ? (
          <section className="p-6 sm:p-8 rounded-2xl border border-border bg-card shadow-sm space-y-6">
            <div className="flex items-center justify-between gap-4 flex-wrap border-b border-border pb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
                  <FileText className="h-5 w-5 text-blue-500" /> Document Reader
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">Read full research paper below or download original PDF.</p>
              </div>
              <a
                href={paper.fileUrl}
                download={`${paper.title.replace(/[^a-z0-9]/gi, "_")}.pdf`}
                target="_blank"
                rel="noreferrer"
              >
                <Button className="rounded-xl font-bold shadow-md">
                  <DownloadSimple className="h-4 w-4" /> Download PDF Document
                </Button>
              </a>
            </div>

            {/* Embedded IFrame / Viewer */}
            <div className="w-full h-[650px] rounded-xl overflow-hidden border border-border bg-slate-900 shadow-inner relative">
              <iframe
                src={paper.fileUrl}
                title={paper.title}
                className="w-full h-full border-0"
              />
            </div>
          </section>
        ) : (
          <div className="p-6 rounded-2xl border border-border bg-secondary/30 text-center">
            <FileText className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm font-semibold text-muted-foreground">No attached PDF file available for this research paper.</p>
          </div>
        )}
      </main>
    </div>
  );
}
