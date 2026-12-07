import React, { useState, useRef } from "react";
import {
  TextB,
  TextItalic,
  TextHOne,
  TextHTwo,
  TextHThree,
  ListBullets,
  ListNumbers,
  Quotes,
  Code,
  Eye,
  PencilSimple,
} from "@phosphor-icons/react";

interface RichTextEditorProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = "Write your research description or abstract here...",
  className = "",
}: RichTextEditorProps) {
  const [tab, setTab] = useState<"write" | "preview">("write");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function insertFormatting(prefix: string, suffix: string = "") {
    const el = textareaRef.current;
    if (!el) {
      onChange(value + prefix + suffix);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selectedText = value.substring(start, end);
    const replacement = prefix + (selectedText || "text") + suffix;
    const newValue = value.substring(0, start) + replacement + value.substring(end);
    onChange(newValue);

    setTimeout(() => {
      el.focus();
      el.setSelectionRange(
        start + prefix.length,
        start + prefix.length + (selectedText ? selectedText.length : 4),
      );
    }, 0);
  }

  function insertLinePrefix(linePrefix: string) {
    const el = textareaRef.current;
    if (!el) {
      onChange(value + "\n" + linePrefix);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selectedText = value.substring(start, end);
    const replacement = `\n${linePrefix}${selectedText || "Item text"}`;
    const newValue = value.substring(0, start) + replacement + value.substring(end);
    onChange(newValue);
  }

  return (
    <div
      className={`rounded-xl border border-border bg-card overflow-hidden flex flex-col ${className}`}
    >
      {/* Editor Header Toolbar */}
      <div className="flex items-center justify-between gap-2 border-b border-border bg-secondary/40 px-3 py-2 flex-wrap">
        <div className="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            onClick={() => insertFormatting("**", "**")}
            className="p-1.5 rounded-md hover:bg-secondary text-foreground text-xs font-semibold transition-colors"
            title="Bold"
          >
            <TextB className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => insertFormatting("*", "*")}
            className="p-1.5 rounded-md hover:bg-secondary text-foreground text-xs font-semibold transition-colors"
            title="Italic"
          >
            <TextItalic className="h-4 w-4" />
          </button>
          <div className="h-4 w-[1px] bg-border mx-1" />
          <button
            type="button"
            onClick={() => insertLinePrefix("# ")}
            className="p-1.5 rounded-md hover:bg-secondary text-foreground text-xs font-semibold transition-colors"
            title="Heading 1"
          >
            <TextHOne className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => insertLinePrefix("## ")}
            className="p-1.5 rounded-md hover:bg-secondary text-foreground text-xs font-semibold transition-colors"
            title="Heading 2"
          >
            <TextHTwo className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => insertLinePrefix("### ")}
            className="p-1.5 rounded-md hover:bg-secondary text-foreground text-xs font-semibold transition-colors"
            title="Heading 3"
          >
            <TextHThree className="h-4 w-4" />
          </button>
          <div className="h-4 w-[1px] bg-border mx-1" />
          <button
            type="button"
            onClick={() => insertLinePrefix("- ")}
            className="p-1.5 rounded-md hover:bg-secondary text-foreground text-xs font-semibold transition-colors"
            title="Bullet List"
          >
            <ListBullets className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => insertLinePrefix("1. ")}
            className="p-1.5 rounded-md hover:bg-secondary text-foreground text-xs font-semibold transition-colors"
            title="Numbered List"
          >
            <ListNumbers className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => insertLinePrefix("> ")}
            className="p-1.5 rounded-md hover:bg-secondary text-foreground text-xs font-semibold transition-colors"
            title="Quote"
          >
            <Quotes className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => insertFormatting("`", "`")}
            className="p-1.5 rounded-md hover:bg-secondary text-foreground text-xs font-semibold transition-colors"
            title="Code / Formula"
          >
            <Code className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Switcher: Write / Preview */}
        <div className="flex items-center gap-1 bg-background/80 p-0.5 rounded-lg border border-border">
          <button
            type="button"
            onClick={() => setTab("write")}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold transition-all ${
              tab === "write"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <PencilSimple className="h-3.5 w-3.5" /> Write
          </button>
          <button
            type="button"
            onClick={() => setTab("preview")}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold transition-all ${
              tab === "preview"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Eye className="h-3.5 w-3.5" /> Preview
          </button>
        </div>
      </div>

      {/* Editor Body */}
      {tab === "write" ? (
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full min-h-[240px] p-4 bg-background text-foreground text-sm font-sans resize-y focus:outline-none focus:ring-0 leading-relaxed"
        />
      ) : (
        <div className="min-h-[240px] p-4 bg-background overflow-y-auto">
          {value.trim() ? (
            <RichTextRenderer content={value} />
          ) : (
            <p className="text-sm text-muted-foreground italic">
              Nothing to preview yet. Switch back to Write mode to enter description.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * RichTextRenderer converts Markdown-like syntax into clean HTML React elements.
 */
export function RichTextRenderer({
  content,
  className = "",
}: {
  content: string;
  className?: string;
}) {
  if (!content) return null;

  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];
  let isNumbered = false;

  function flushList() {
    if (listItems.length === 0) return;
    if (isNumbered) {
      elements.push(
        <ol
          key={`ol-${elements.length}`}
          className="list-decimal list-inside space-y-1.5 my-3 pl-2 text-foreground/90"
        >
          {listItems.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {formatInlineText(item)}
            </li>
          ))}
        </ol>,
      );
    } else {
      elements.push(
        <ul
          key={`ul-${elements.length}`}
          className="list-disc list-inside space-y-1.5 my-3 pl-2 text-foreground/90"
        >
          {listItems.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {formatInlineText(item)}
            </li>
          ))}
        </ul>,
      );
    }
    listItems = [];
  }

  lines.forEach((line, lineIdx) => {
    const trimmed = line.trim();

    // Check for bullet list
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      if (isNumbered) flushList();
      isNumbered = false;
      listItems.push(trimmed.substring(2));
      return;
    }

    // Check for numbered list
    const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
    if (numMatch) {
      if (!isNumbered) flushList();
      isNumbered = true;
      listItems.push(numMatch[2]);
      return;
    }

    // Flush any pending list if line is not a list item
    flushList();

    if (!trimmed) {
      elements.push(<div key={`blank-${lineIdx}`} className="h-3" />);
      return;
    }

    // Headings
    if (trimmed.startsWith("# ")) {
      elements.push(
        <h1
          key={`h1-${lineIdx}`}
          className="font-display text-2xl font-bold text-foreground mt-4 mb-2"
        >
          {formatInlineText(trimmed.substring(2))}
        </h1>,
      );
      return;
    }
    if (trimmed.startsWith("## ")) {
      elements.push(
        <h2
          key={`h2-${lineIdx}`}
          className="font-display text-xl font-bold text-foreground mt-4 mb-2"
        >
          {formatInlineText(trimmed.substring(3))}
        </h2>,
      );
      return;
    }
    if (trimmed.startsWith("### ")) {
      elements.push(
        <h3
          key={`h3-${lineIdx}`}
          className="font-display text-lg font-bold text-foreground mt-3 mb-1.5"
        >
          {formatInlineText(trimmed.substring(4))}
        </h3>,
      );
      return;
    }

    // Blockquotes
    if (trimmed.startsWith("> ")) {
      elements.push(
        <blockquote
          key={`quote-${lineIdx}`}
          className="border-l-4 border-primary bg-primary/5 pl-4 py-2 my-3 rounded-r-lg italic text-foreground/90"
        >
          {formatInlineText(trimmed.substring(2))}
        </blockquote>,
      );
      return;
    }

    // Regular Paragraph
    elements.push(
      <p key={`p-${lineIdx}`} className="text-foreground/85 leading-relaxed my-2">
        {formatInlineText(line)}
      </p>,
    );
  });

  flushList();

  return <div className={`space-y-1 ${className}`}>{elements}</div>;
}

function formatInlineText(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  let remaining = text;
  let keyIdx = 0;

  while (remaining.length > 0) {
    // Bold
    const boldMatch = remaining.match(/^(.*?)\*\*(.*?)\*\*(.*)/s);
    if (boldMatch) {
      if (boldMatch[1]) parts.push(boldMatch[1]);
      parts.push(
        <strong key={`b-${keyIdx++}`} className="font-bold text-foreground">
          {boldMatch[2]}
        </strong>,
      );
      remaining = boldMatch[3];
      continue;
    }

    // Italic
    const italicMatch = remaining.match(/^(.*?)\*(.*?)\*(.*)/s);
    if (italicMatch) {
      if (italicMatch[1]) parts.push(italicMatch[1]);
      parts.push(
        <em key={`i-${keyIdx++}`} className="italic">
          {italicMatch[2]}
        </em>,
      );
      remaining = italicMatch[3];
      continue;
    }

    // Inline Code
    const codeMatch = remaining.match(/^(.*?)`(.*?)`(.*)/s);
    if (codeMatch) {
      if (codeMatch[1]) parts.push(codeMatch[1]);
      parts.push(
        <code
          key={`c-${keyIdx++}`}
          className="px-1.5 py-0.5 rounded bg-secondary text-foreground text-xs font-mono"
        >
          {codeMatch[2]}
        </code>,
      );
      remaining = codeMatch[3];
      continue;
    }

    parts.push(remaining);
    break;
  }

  return <>{parts}</>;
}
