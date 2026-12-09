"use client";

import * as React from "react";
import { Check, ChevronDown, Search } from "lucide-react";

export type SelectOpt = { value: string; label: string };

/**
 * Curved custom dropdown with optional live search input at the top.
 */
export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = "Select option",
  searchPlaceholder = "Search...",
  emptyLabel = "No matching options",
  allLabel,
  searchable = true,
}: {
  options: SelectOpt[];
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyLabel?: string;
  allLabel?: string;
  searchable?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (!open) return;
    if (searchable) {
      inputRef.current?.focus();
    }
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open, searchable]);

  const selectedOption = options.find((o) => o.value === value);
  const displayText = value
    ? selectedOption?.label || placeholder
    : allLabel || placeholder;

  const q = query.trim().toLowerCase();
  const matching = q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;

  function choose(nextVal: string) {
    onChange(nextVal);
    setOpen(false);
    setQuery("");
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setQuery("");
        }}
        className="flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-input bg-card px-3.5 py-2 text-left text-sm text-foreground shadow-xs transition-colors focus-visible:border-primary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/15"
      >
        <span className="truncate">{displayText}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1.5 min-w-full w-max max-w-[min(90vw,420px)] rounded-2xl border border-border bg-white shadow-lg overflow-hidden">
          {searchable && (
            <div className="p-2 border-b border-border bg-secondary/20">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="h-8 w-full rounded-lg border border-input bg-white pl-8 pr-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
              </div>
            </div>
          )}
          <div className="max-h-60 overflow-y-auto py-1">
            {allLabel && (!q || allLabel.toLowerCase().includes(q)) && (
              <button
                type="button"
                onClick={() => choose("")}
                className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-secondary/60 ${
                  value === "" ? "bg-primary/10 font-semibold text-primary" : ""
                }`}
              >
                <span className="truncate">{allLabel}</span>
                {value === "" && <Check className="size-3.5 shrink-0" />}
              </button>
            )}
            {matching.length === 0 ? (
              <p className="px-3 py-2 text-xs text-muted-foreground">{emptyLabel}</p>
            ) : (
              matching.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => choose(opt.value)}
                  className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-secondary/60 ${
                    value === opt.value ? "bg-primary/10 font-semibold text-primary" : ""
                  }`}
                >
                  <span className="leading-snug">{opt.label}</span>
                  {value === opt.value && <Check className="size-3.5 shrink-0" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
