import React from "react";
import { usePdfUrl } from "@/lib/pdf-utils";
import { ArrowSquareOut, DownloadSimple, FileText } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

interface PdfViewerProps {
  url: string;
  title: string;
  className?: string;
  height?: string;
}

export function PdfViewer({ url, title, className = "", height = "h-[550px]" }: PdfViewerProps) {
  const blobUrl = usePdfUrl(url);

  if (!url) {
    return (
      <div className={`w-full ${height} flex flex-col items-center justify-center p-8 text-center rounded-xl border border-border bg-muted/20 ${className}`}>
        <FileText className="h-10 w-10 text-muted-foreground mb-2" />
        <p className="text-sm font-semibold text-muted-foreground">No PDF attached to this paper.</p>
      </div>
    );
  }

  const safeFilename = `${title.replace(/[^a-z0-9]/gi, "_")}.pdf`;

  return (
    <div className={`w-full flex flex-col rounded-xl overflow-hidden border border-border bg-slate-950 ${className}`}>
      {/* Quick Action Top Bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-border/80 text-xs text-slate-300">
        <span className="font-medium truncate max-w-sm flex items-center gap-1.5">
          <FileText className="h-4 w-4 text-primary" /> {safeFilename}
        </span>
        <div className="flex items-center gap-2">
          {blobUrl && (
            <a
              href={blobUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors"
            >
              <ArrowSquareOut className="h-3.5 w-3.5" /> Open in New Tab
            </a>
          )}
        </div>
      </div>

      {/* PDF Viewport */}
      <div className={`w-full ${height} relative bg-slate-900`}>
        {blobUrl ? (
          <object
            data={blobUrl}
            type="application/pdf"
            className="w-full h-full"
            title={title}
          >
            <iframe
              src={blobUrl}
              title={title}
              className="w-full h-full border-0"
            >
              <div className="h-full flex flex-col items-center justify-center p-8 text-center text-slate-300">
                <FileText className="h-12 w-12 text-slate-400 mb-3" />
                <p className="text-sm font-semibold mb-2">PDF preview cannot be embedded directly in this browser.</p>
                <a
                  href={blobUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-md"
                >
                  <ArrowSquareOut className="h-4 w-4" /> Open PDF in New Window
                </a>
              </div>
            </iframe>
          </object>
        ) : (
          <div className="h-full flex items-center justify-center p-8 text-center text-slate-400">
            <p className="text-sm">Loading PDF document...</p>
          </div>
        )}
      </div>
    </div>
  );
}
