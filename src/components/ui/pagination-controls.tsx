import React from "react";
import {
  CaretLeft,
  CaretRight,
  CaretDoubleLeft,
  CaretDoubleRight,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

export interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  totalItems?: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  className?: string;
  itemLabel?: string;
  variant?: "table" | "cards";
}

export function PaginationControls({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50],
  className = "",
  itemLabel = "items",
  variant = "cards",
}: PaginationControlsProps) {
  // If there are 0 or only 1 page and less than minimum page size, don't show pagination unless desired
  if (totalPages <= 1 && (!totalItems || totalItems <= (pageSize || 10))) {
    return null;
  }

  const validCurrentPage = Math.min(Math.max(1, currentPage), Math.max(1, totalPages));

  // Compute start and end items
  const startItem =
    totalItems !== undefined && totalItems > 0
      ? (validCurrentPage - 1) * (pageSize || 10) + 1
      : 0;
  const endItem =
    totalItems !== undefined
      ? Math.min(validCurrentPage * (pageSize || 10), totalItems)
      : 0;

  // Generate visible page numbers with ellipsis
  const getPageNumbers = () => {
    const delta = 1; // Number of pages before and after current
    const range: (number | "ellipsis")[] = [];

    const left = validCurrentPage - delta;
    const right = validCurrentPage + delta;

    for (let i = 1; i <= totalPages; i++) {
      if (
        i === 1 ||
        i === totalPages ||
        (i >= left && i <= right)
      ) {
        range.push(i);
      } else if (
        range[range.length - 1] !== "ellipsis"
      ) {
        range.push("ellipsis");
      }
    }

    return range;
  };

  const pageNumbers = getPageNumbers();

  if (variant === "table") {
    return (
      <div
        className={`px-4 py-3 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 bg-secondary/20 text-xs ${className}`}
      >
        <div className="flex items-center gap-3 text-muted-foreground">
          {totalItems !== undefined && totalItems > 0 && (
            <span>
              Showing <span className="font-bold text-foreground">{startItem}</span> to{" "}
              <span className="font-bold text-foreground">{endItem}</span> of{" "}
              <span className="font-bold text-foreground">{totalItems}</span> {itemLabel}
            </span>
          )}

          {onPageSizeChange && (
            <div className="flex items-center gap-1.5 ml-2">
              <span className="text-[11px] text-muted-foreground">Per page:</span>
              <select
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                className="h-7 px-2 rounded-lg border border-input bg-background font-semibold text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {pageSizeOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(1)}
            disabled={validCurrentPage === 1}
            className="h-7 w-7 p-0 rounded-lg"
            title="First Page"
          >
            <CaretDoubleLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(validCurrentPage - 1)}
            disabled={validCurrentPage === 1}
            className="h-7 w-7 p-0 rounded-lg"
            title="Previous Page"
          >
            <CaretLeft className="h-3.5 w-3.5" />
          </Button>

          <div className="flex items-center gap-1 mx-1">
            {pageNumbers.map((p, idx) =>
              p === "ellipsis" ? (
                <span key={`ellipsis-${idx}`} className="px-1.5 text-muted-foreground text-xs">
                  …
                </span>
              ) : (
                <button
                  key={p}
                  onClick={() => onPageChange(p)}
                  className={`h-7 min-w-[28px] px-1.5 rounded-lg text-xs font-bold transition-colors ${
                    p === validCurrentPage
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  {p}
                </button>
              )
            )}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(validCurrentPage + 1)}
            disabled={validCurrentPage === totalPages}
            className="h-7 w-7 p-0 rounded-lg"
            title="Next Page"
          >
            <CaretRight className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(totalPages)}
            disabled={validCurrentPage === totalPages}
            className="h-7 w-7 p-0 rounded-lg"
            title="Last Page"
          >
            <CaretDoubleRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    );
  }

  // Cards / Public gallery variant
  return (
    <div
      className={`mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-card border border-border/80 shadow-xs ${className}`}
    >
      <div className="text-xs sm:text-sm font-semibold text-muted-foreground">
        {totalItems !== undefined && totalItems > 0 ? (
          <span>
            Showing <span className="text-foreground font-bold">{startItem}</span>–
            <span className="text-foreground font-bold">{endItem}</span> of{" "}
            <span className="text-foreground font-bold">{totalItems}</span> {itemLabel}
          </span>
        ) : (
          <span>
            Page <span className="text-foreground font-bold">{validCurrentPage}</span> of{" "}
            <span className="text-foreground font-bold">{totalPages}</span>
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            onPageChange(validCurrentPage - 1);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          disabled={validCurrentPage === 1}
          className="h-9 px-3 rounded-xl font-bold text-xs gap-1"
        >
          <CaretLeft className="h-3.5 w-3.5" /> Prev
        </Button>

        <div className="flex items-center gap-1 mx-1">
          {pageNumbers.map((p, idx) =>
            p === "ellipsis" ? (
              <span key={`ellipsis-${idx}`} className="px-1.5 text-muted-foreground text-xs">
                …
              </span>
            ) : (
              <button
                key={p}
                onClick={() => {
                  onPageChange(p);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`h-9 min-w-[36px] px-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all ${
                  p === validCurrentPage
                    ? "bg-primary text-primary-foreground shadow-xs scale-105"
                    : "bg-secondary/40 text-muted-foreground hover:text-foreground hover:bg-secondary"
                }`}
              >
                {p}
              </button>
            )
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            onPageChange(validCurrentPage + 1);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          disabled={validCurrentPage === totalPages}
          className="h-9 px-3 rounded-xl font-bold text-xs gap-1"
        >
          Next <CaretRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
