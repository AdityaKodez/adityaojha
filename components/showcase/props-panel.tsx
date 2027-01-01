"use client";

import { RotateCcw } from "@/components/shared/site-icons";
import { Slider as SliderPrimitive, Switch as SwitchPrimitive } from "radix-ui";
import { useMemo, type ReactNode } from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  buildPlaygroundSnippet,
  playgroundPalettes,
} from "@/config/playground";
import type {
  PlaygroundControl,
  PlaygroundSchema,
  PlaygroundValues,
} from "@/config/types";
import { trackEvent } from "@/lib/analytics";
import { useCopy } from "@/lib/use-copy";
import { cn } from "@/lib/utils";
import { CopyStatusIcon } from "@/components/showcase/copy-status-icon";

/** Shared row: fixed label column, control, readout. */
function ControlRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-24 shrink-0 text-xs text-muted-foreground">
        {label}
      </span>
      {children}
    </div>
  );
}

function PaletteControl({
  control,
  value,
  onChange,
}: {
  control: Extract<PlaygroundControl, { kind: "palette" }>;
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <ControlRow label={control.label ?? "Palette"}>
      <div className="flex flex-wrap items-center gap-2" role="group">
        {playgroundPalettes.map((palette) => {
          const isActive = palette.id === value;
          return (
            <Tooltip key={palette.id}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => onChange(palette.id)}
                  aria-pressed={isActive}
                  aria-label={palette.label}
                  className={cn(
                    "h-9 w-14 overflow-hidden rounded-lg border p-0.5 micro-transition focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                    isActive
                      ? "border-foreground"
                      : "border-border hover:border-foreground/30",
                  )}
                >
                  <span className="flex h-full w-full overflow-hidden rounded-[5px]">
                    {palette.colors.map((color) => (
                      <span
                        key={color}
                        className="h-full flex-1"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </span>
                </button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{palette.label}</p>
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </ControlRow>
  );
}

function SliderControl({
  control,
  value,
  onChange,
  onCommit,
}: {
  control: Extract<PlaygroundControl, { kind: "slider" }>;
  value: number;
  onChange: (next: number) => void;
  onCommit: () => void;
}) {
  const readout = control.format ? control.format(value) : value.toFixed(2);

  return (
    <ControlRow label={control.label}>
      <SliderPrimitive.Root
        value={[value]}
        min={control.min}
        max={control.max}
        step={control.step}
        onValueChange={([next]) => onChange(next)}
        onValueCommit={onCommit}
        className="relative flex h-5 w-full max-w-64 touch-none items-center select-none"
      >
        <SliderPrimitive.Track className="relative h-1 w-full grow rounded-full bg-foreground/15">
          <SliderPrimitive.Range className="absolute h-full rounded-full bg-foreground/50" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb
          aria-label={control.label}
          className="block size-3 rounded-full border border-foreground/30 bg-background shadow-sm micro-transition hover:scale-110 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        />
      </SliderPrimitive.Root>
      <span className="shrink-0 font-mono text-[11px] tabular-nums text-foreground">
        {readout}
      </span>
    </ControlRow>
  );
}

function ToggleControl({
  control,
  value,
  onChange,
}: {
  control: Extract<PlaygroundControl, { kind: "toggle" }>;
  value: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <ControlRow label={control.label}>
      <SwitchPrimitive.Root
        checked={value}
        onCheckedChange={onChange}
        aria-label={control.label}
        className="relative h-4 w-7 shrink-0 rounded-full border border-border bg-muted micro-transition data-[state=checked]:border-foreground/40 data-[state=checked]:bg-foreground/80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        <SwitchPrimitive.Thumb className="block size-3 translate-x-px rounded-full bg-background shadow-sm micro-transition data-[state=checked]:translate-x-3" />
      </SwitchPrimitive.Root>
      {control.description ? (
        <span className="min-w-0 text-xs text-muted-foreground">
          {control.description}
        </span>
      ) : null}
    </ControlRow>
  );
}

function SegmentedControl({
  control,
  value,
  onChange,
}: {
  control: Extract<PlaygroundControl, { kind: "segmented" }>;
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <ControlRow label={control.label}>
      <div
        role="group"
        aria-label={control.label}
        className="inline-flex min-w-0 flex-wrap rounded-md border bg-muted/40 p-0.5"
      >
        {control.options.map((option) => {
          const isActive = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              aria-pressed={isActive}
              className={cn(
                "rounded-[5px] px-2.5 py-1 text-xs micro-transition focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                isActive
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </ControlRow>
  );
}

export type PropsPanelProps = {
  componentId: string;
  schema: PlaygroundSchema;
  values: PlaygroundValues;
  /** True while every control still sits on its default. */
  isDefault: boolean;
  onChange: (key: string, value: string | number | boolean) => void;
  onReset: () => void;
};

/**
 * Live props panel for a component preview. Values only ever reach the
 * preview; the props table in the docs is static and stays as written.
 */
export function PropsPanel({
  componentId,
  schema,
  values,
  isDefault,
  onChange,
  onReset,
}: PropsPanelProps) {
  const { status, copy } = useCopy();
  const snippet = useMemo(
    () => buildPlaygroundSnippet(schema, values),
    [schema, values],
  );

  const handleCopy = () => {
    void copy(snippet);
    trackEvent("playground_props_copied", { component_id: componentId });
  };

  const handleReset = () => {
    onReset();
    trackEvent("playground_props_reset", { component_id: componentId });
  };

  const setValue = (
    control: PlaygroundControl,
    next: string | number | boolean,
  ) => {
    onChange(control.key, next);
  };

  const commit = (control: PlaygroundControl) => {
    trackEvent("playground_prop_changed", {
      component_id: componentId,
      prop: control.key,
      control: control.kind,
    });
  };

  const renderControl = (control: PlaygroundControl) => {
    if (control.kind === "palette") {
      return (
        <PaletteControl
          key={control.key}
          control={control}
          value={String(values[control.key])}
          onChange={(next) => {
            setValue(control, next);
            commit(control);
          }}
        />
      );
    }

    if (control.kind === "slider") {
      return (
        <SliderControl
          key={control.key}
          control={control}
          value={Number(values[control.key])}
          onChange={(next) => setValue(control, next)}
          onCommit={() => commit(control)}
        />
      );
    }

    if (control.kind === "toggle") {
      return (
        <ToggleControl
          key={control.key}
          control={control}
          value={Boolean(values[control.key])}
          onChange={(next) => {
            setValue(control, next);
            commit(control);
          }}
        />
      );
    }

    return (
      <SegmentedControl
        key={control.key}
        control={control}
        value={String(values[control.key])}
        onChange={(next) => {
          setValue(control, next);
          commit(control);
        }}
      />
    );
  };

  /* Wide choices (segmented, palette) fill the left column, compact ones
     (toggles, sliders) the right. Narrow panels stack them in one column. */
  const wide = schema.controls.filter(
    (control) => control.kind === "segmented" || control.kind === "palette",
  );
  const compact = schema.controls.filter(
    (control) => control.kind === "toggle" || control.kind === "slider",
  );
  const split = wide.length > 0 && compact.length > 0;

  const controls = split ? (
    <div className="grid gap-4 @2xl:grid-cols-[auto_minmax(0,1fr)] @2xl:gap-x-10">
      <div className="flex min-w-0 flex-col gap-4">
        {wide.map(renderControl)}
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        {compact.map(renderControl)}
      </div>
    </div>
  ) : (
    <div className="flex flex-col gap-4">
      {schema.controls.map(renderControl)}
    </div>
  );

  return (
    <section aria-label="Props" className="mb-4 rounded-[28px] bg-muted p-5">
      {/* One container, one level. The tint is the whole separation: no
          border, and no second box nested inside to hold the controls. Every
          control sits right after its label, so nothing stretches across. */}
      <div className="@container flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-base font-medium tracking-tight">Props</h2>
          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label="Copy props"
                  className="flex items-center gap-1.5 rounded-sm px-2 py-1 text-xs text-muted-foreground micro-transition hover:bg-muted/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <CopyStatusIcon status={status} />
                  Copy
                </button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{status === "copied" ? "Copied!" : "Copy props"}</p>
              </TooltipContent>
            </Tooltip>

            <button
              type="button"
              onClick={handleReset}
              disabled={isDefault}
              aria-label="Reset props"
              className="flex items-center gap-1.5 rounded-sm px-2 py-1 text-xs text-muted-foreground micro-transition hover:bg-muted/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
            >
              <RotateCcw className="size-3.5" />
              Reset
            </button>
          </div>
        </div>

        {controls}
      </div>
    </section>
  );
}
