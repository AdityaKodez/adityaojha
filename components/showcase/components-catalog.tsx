"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";

import type { ComponentCategory, ComponentDoc } from "@/config/types";
import { componentCategories } from "@/config/components";
import { PortfolioSticker } from "@/components/shared/portfolio-sticker";
import { Search, X } from "@/components/shared/site-icons";
import { cn } from "@/lib/utils";

interface ComponentsCatalogProps {
  components: ComponentDoc[];
}

type CategoryFilter = "all" | ComponentCategory;

function matchesQuery(component: ComponentDoc, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  const haystack = [
    component.title,
    component.id,
    component.summary ?? "",
    component.description,
    component.category,
  ]
    .join(" ")
    .toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

export function ComponentsCatalog({ components }: ComponentsCatalogProps) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>("all");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const tokens = useMemo(
    () => query.trim().toLowerCase().split(/\s+/).filter(Boolean),
    [query],
  );

  const searchMatches = useMemo(
    () => components.filter((component) => matchesQuery(component, tokens)),
    [components, tokens],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: searchMatches.length,
      ai: 0,
      interactive: 0,
      navigation: 0,
      data: 0,
      utilities: 0,
      visual: 0,
    };
    for (const component of searchMatches) {
      counts[component.category] += 1;
    }
    return counts;
  }, [searchMatches]);

  const filteredComponents = useMemo(() => {
    if (activeCategory === "all") return searchMatches;
    return searchMatches.filter(
      (component) => component.category === activeCategory,
    );
  }, [searchMatches, activeCategory]);

  const isFiltered = query.trim().length > 0 || activeCategory !== "all";

  const handleClearSearch = () => {
    setQuery("");
    searchInputRef.current?.focus();
  };

  const handleReset = () => {
    setQuery("");
    setActiveCategory("all");
    searchInputRef.current?.focus();
  };

  return (
    <div>
      <div className="flex flex-col gap-3 border-y border-dashed bg-background px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="relative flex flex-1 items-center">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 size-3.5 text-muted-foreground"
            />
            <input
              ref={searchInputRef}
              type="text"
              role="searchbox"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape" && query) {
                  event.preventDefault();
                  setQuery("");
                }
              }}
              placeholder={`Search ${components.length} components...`}
              aria-label="Search components"
              className="h-9 w-full rounded-lg bg-muted/25 pl-9 pr-8 text-sm text-foreground ring-1 ring-inset ring-border/80 placeholder:text-muted-foreground/80 micro-transition focus:bg-background focus:outline-none focus:ring-foreground/40"
            />
            {query ? (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                className="absolute right-1.5 flex size-6 items-center justify-center rounded-md text-muted-foreground micro-transition hover:bg-muted/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>

          <span
            aria-live="polite"
            aria-atomic="true"
            className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground"
          >
            <span aria-hidden="true">
              {filteredComponents.length} / {components.length}
            </span>
            <span className="sr-only">
              {filteredComponents.length} of {components.length}{" "}
              {components.length === 1 ? "component" : "components"} shown
            </span>
          </span>
        </div>

        <div
          role="group"
          aria-label="Filter components by category"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            onClick={() => setActiveCategory("all")}
            aria-pressed={activeCategory === "all"}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs micro-transition focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
              activeCategory === "all"
                ? "bg-foreground text-background"
                : "bg-muted/30 text-muted-foreground ring-1 ring-inset ring-border/80 hover:bg-muted/60 hover:text-foreground",
            )}
          >
            <span>All</span>
            <span
              className={cn(
                "font-mono text-[10px] tabular-nums",
                activeCategory === "all"
                  ? "text-background/75"
                  : "text-muted-foreground/80",
              )}
            >
              {categoryCounts.all}
            </span>
          </button>

          {componentCategories.map((category) => {
            const count = categoryCounts[category.id];
            const isActive = activeCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setActiveCategory(category.id)}
                aria-pressed={isActive}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs micro-transition focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                  isActive
                    ? "bg-foreground text-background"
                    : "bg-muted/30 text-muted-foreground ring-1 ring-inset ring-border/80 hover:bg-muted/60 hover:text-foreground",
                  !isActive && count === 0 && "opacity-50",
                )}
              >
                <span>{category.label}</span>
                <span
                  className={cn(
                    "font-mono text-[10px] tabular-nums",
                    isActive
                      ? "text-background/75"
                      : "text-muted-foreground/80",
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredComponents.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
          <p className="text-sm text-muted-foreground">
            No components match your filter.
          </p>
          {isFiltered ? (
            <button
              type="button"
              onClick={handleReset}
              className="rounded-full bg-muted/40 px-3 py-1.5 text-xs font-medium text-foreground ring-1 ring-inset ring-border micro-transition hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              Reset filters
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2">
          {filteredComponents.map((c) => {
            return (
              <Link
                key={c.id}
                href={`/components/${c.id}`}
                className="group group/component-card relative flex items-stretch border-b sm:border-b-0"
              >
                <div className="relative z-10 flex h-full w-full items-center gap-4 px-4 py-5 transition-colors hover:bg-muted/10">
                  <PortfolioSticker
                    name={c.icon}
                    className="micro-transition size-9 shrink-0 motion-safe:pointer-fine:group-hover/component-card:[transform:translateY(-2px)_rotate(6deg)]"
                  />
                  <div className="flex min-w-0 grow flex-col">
                    <div className="flex items-center gap-1.5">
                      <h3 className="truncate text-sm font-medium tracking-tight text-foreground">
                        {c.title}
                      </h3>
                      {c.new && (
                        <span className="shrink-0 rounded-full bg-primary px-1.5 py-0.5 font-mono text-[9px] leading-3 font-medium text-primary-foreground">
                          New
                        </span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {c.summary ?? c.description}
                    </p>
                  </div>
                </div>
                <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-muted-foreground/5" />
                <div className="blueprint-bg pointer-events-none absolute inset-0 opacity-50 transition-opacity group-hover:opacity-100" />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
