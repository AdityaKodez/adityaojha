import type {
  PlaygroundPalette,
  PlaygroundSchema,
  PlaygroundValues,
} from "./types";

/**
 * The heatmap's zero-contribution cell. Theme-aware, with the same literal
 * fallback the component itself uses so the panel never paints a bright ramp
 * colour into the empty cells.
 */
const HEATMAP_EMPTY_CELL = "var(--heatmap-level-0, oklch(0.92 0 0))";

/**
 * Colour ramps offered by the preview props panel. Fixed set, no custom picker
 * in v1: a component either maps a ramp onto its own props or gets no palette
 * control at all.
 *
 * `theme` is the site's own tokens rather than literals, so a component that
 * defaults to `var(--token)` colours can keep them.
 */
export const playgroundPalettes: PlaygroundPalette[] = [
  {
    id: "heat",
    label: "Heat",
    colors: ["#22c55e", "#84cc16", "#eab308", "#f97316", "#ef4444"],
  },
  {
    id: "aurora",
    label: "Aurora",
    colors: ["#22d3ee", "#38bdf8", "#818cf8", "#a78bfa", "#e879f9"],
  },
  {
    id: "ember",
    label: "Ember",
    colors: ["#fbbf24", "#fb923c", "#f87171", "#e11d48", "#9f1239"],
  },
  {
    id: "midnight",
    label: "Midnight",
    colors: ["#1e293b", "#334155", "#64748b", "#94a3b8", "#e2e8f0"],
  },
  {
    id: "mono",
    label: "Mono",
    colors: ["#525252", "#737373", "#a3a3a3", "#d4d4d4", "#fafafa"],
  },
  // Index 0 is the empty cell here, so it stays a theme token rather than a
  // ramp colour; the four greens are the real GitHub contribution scale.
  {
    id: "github",
    label: "GitHub",
    colors: [
      HEATMAP_EMPTY_CELL,
      "#9be9a8",
      "#40c463",
      "#30a14e",
      "#216e39",
    ],
  },
  // Last rather than first: in dark mode the token ramp reads as a near-empty
  // swatch, so the vivid ramps lead and this stays the "match my theme" option.
  {
    id: "theme",
    label: "Theme",
    colors: [
      "var(--background)",
      "var(--muted)",
      "var(--muted-foreground)",
      "var(--border)",
      "var(--primary)",
    ],
  },
];

const FALLBACK_PALETTE = playgroundPalettes[0];

export function findPalette(id: string): PlaygroundPalette {
  return playgroundPalettes.find((palette) => palette.id === id) ?? FALLBACK_PALETTE;
}

/**
 * Control schemas, one entry per component that has a live props panel.
 * Components without an entry render the preview exactly as they did before.
 *
 * Slider defaults mirror what each demo passes, so the first paint is
 * unchanged, and the keys match the documented prop names so the copied
 * snippet reads like the props table.
 */
const PLAYGROUNDS: Record<string, PlaygroundSchema> = {
  "press-button": {
    componentName: "PressButton",
    controls: [
      {
        kind: "segmented", key: "variant", label: "Variant", default: "default",
        options: [
          { value: "default", label: "Default" }, { value: "secondary", label: "Secondary" },
          { value: "outline", label: "Outline" }, { value: "destructive", label: "Destructive" },
          { value: "ghost", label: "Ghost" }, { value: "link", label: "Link" },
          { value: "push", label: "Push" },
        ],
      },
      {
        kind: "segmented", key: "size", label: "Size", default: "lg",
        options: [
          { value: "xs", label: "XS" }, { value: "sm", label: "Small" },
          { value: "default", label: "Default" }, { value: "lg", label: "Large" },
          { value: "icon", label: "Icon" },
        ],
      },
      {
        kind: "segmented", key: "state", label: "State", default: "idle",
        options: [
          { value: "idle", label: "Idle" }, { value: "loading", label: "Loading" },
          { value: "success", label: "Success" },
        ],
      },
      { kind: "toggle", key: "flat", label: "Flat", default: false },
      { kind: "toggle", key: "rounded", label: "Rounded", default: false },
      { kind: "toggle", key: "disabled", label: "Disabled", default: false },
    ],
    resolve: (values) => ({ ...values }),
  },
  "usage-card": {
    componentName: "UsageCard",
    controls: [
      {
        kind: "slider",
        key: "value",
        label: "Value",
        min: 0,
        max: 25,
        step: 1,
        default: 18,
        format: (value) => `${value} / 25`,
      },
      {
        kind: "slider",
        key: "dangerThreshold",
        label: "Danger threshold",
        min: 50,
        max: 100,
        step: 5,
        default: 80,
        format: (value) => `${value}%`,
      },
      {
        kind: "segmented",
        key: "status",
        label: "Status",
        options: [
          { value: "auto", label: "Auto" },
          { value: "good", label: "Good" },
          { value: "warning", label: "Warning" },
          { value: "action-required", label: "Action required" },
        ],
        default: "auto",
      },
      {
        kind: "toggle",
        key: "showStatus",
        label: "Status pill",
        description: "Show the semantic badge in the header",
        default: true,
      },
    ],
    // The demo owns the label, limit, and icon; the panel drives value and badge state.
    resolve: (values) => ({
      value: values.value,
      dangerThreshold: values.dangerThreshold,
      status: values.status === "auto" ? undefined : values.status,
      showStatus: values.showStatus,
    }),
  },
  bookshelf: {
    componentName: "Bookshelf",
    controls: [
      {
        kind: "slider",
        key: "liftAmount",
        label: "Hover lift",
        min: 0,
        max: 20,
        step: 2,
        default: 10,
        format: (value) => `${value}px`,
      },
    ],
    // The demo owns the book collection and initial selection.
    resolve: (values) => ({ liftAmount: values.liftAmount }),
  },
  "fluid-testimonial-card": {
    componentName: "FluidTestimonialCard",
    controls: [
      { kind: "palette", key: "colors", label: "Gradient colors", default: "ember" },
      {
        kind: "slider",
        key: "liftAmount",
        label: "Hover lift",
        min: 0,
        max: 32,
        step: 2,
        default: 14,
        format: (value) => `${value}px`,
      },
    ],
    resolve: (values, palette) => ({
      // Keep the component's warm default palette on the initial preview.
      colors: palette.id === "ember" ? undefined : [palette.colors[1], palette.colors[2], palette.colors[4]],
      liftAmount: values.liftAmount,
    }),
  },
  "emoji-reactions": {
    componentName: "EmojiReactions",
    controls: [
      { kind: "toggle", key: "disabled", label: "Disabled", default: false },
    ],
    resolve: (values) => ({ disabled: values.disabled }),
  },
  "todo-list": {
    componentName: "TodoList",
    controls: [
      {
        kind: "toggle",
        key: "disabled",
        label: "Disabled",
        default: false,
      },
    ],
    resolve: (values) => ({ disabled: values.disabled }),
  },
  "theme-switcher": {
    componentName: "ThemeSwitcher",
    controls: [
      {
        kind: "toggle",
        key: "disabled",
        label: "Disabled",
        default: false,
      },
    ],
    resolve: (values) => ({ disabled: values.disabled }),
  },
  "ask-ai": {
    componentName: "AskAI",
    controls: [
      {
        kind: "segmented",
        key: "trigger",
        label: "Trigger",
        options: [
          { value: "pill", label: "Pill" },
          { value: "blob", label: "Blob only" },
        ],
        default: "pill",
      },
      {
        kind: "segmented",
        key: "size",
        label: "Size",
        options: [
          { value: "default", label: "Default" },
          { value: "compact", label: "Compact" },
        ],
        default: "default",
      },
      {
        kind: "segmented",
        key: "side",
        label: "Popover",
        options: [
          { value: "top", label: "Top" },
          { value: "bottom", label: "Bottom" },
          { value: "left", label: "Left" },
          { value: "right", label: "Right" },
        ],
        default: "top",
      },
    ],
    // The demo owns the copy; the snippet shows the controls only.
    resolve: (values) => ({
      size: values.size,
      blobOnly: values.trigger === "blob",
      side: values.side,
    }),
  },

  "dotted-world-map": {
    componentName: "DottedWorldMap",
    controls: [
      { kind: "palette", key: "palette", default: "heat" },
      {
        kind: "slider",
        key: "dotRadius",
        label: "Dot radius",
        min: 1,
        max: 4,
        step: 0.1,
        default: 2,
      },
      {
        kind: "slider",
        key: "spacing",
        label: "Spacing",
        min: 4,
        max: 10,
        step: 1,
        default: 6,
        format: (value) => String(value),
      },
      {
        kind: "slider",
        key: "baseOpacity",
        label: "Base opacity",
        min: 0.05,
        max: 1,
        step: 0.05,
        default: 0.92,
      },
      {
        kind: "toggle",
        key: "showMarkers",
        label: "Markers",
        description: "Marker and tooltip per point",
        default: true,
      },
      {
        kind: "toggle",
        key: "showLegend",
        label: "Legend",
        description: "Colour scale under the map",
        default: true,
      },
    ],
    // The demo owns the point data, so the snippet shows the styling props only.
    omitFromSnippet: ["baseColor"],
    resolve: (values, palette) => ({
      colors: palette.colors,
      baseColor: palette.colors[0],
      dotRadius: values.dotRadius,
      spacing: values.spacing,
      baseOpacity: values.baseOpacity,
      showMarkers: values.showMarkers,
      showLegend: values.showLegend,
    }),
  },

  "github-map": {
    componentName: "GitHubCalendar",
    controls: [
      { kind: "palette", key: "palette", default: "theme" },
      {
        kind: "toggle",
        key: "showCounts",
        label: "Counts",
        description: "Show numbers inside active dots",
        default: true,
      },
      {
        kind: "toggle",
        key: "showLegend",
        label: "Legend",
        description: "Intensity scale below the grid",
        default: true,
      },
    ],
    resolve: (values, palette) => ({
      // Keep the component's theme-aware blue heatmap tokens on the default preview.
      colors:
        palette.id === "theme"
          ? undefined
          : [HEATMAP_EMPTY_CELL, ...palette.colors.slice(1)],
      showCounts: values.showCounts,
      showLegend: values.showLegend,
    }),
  },

  snake: {
    componentName: "Snake",
    controls: [
      { kind: "palette", key: "palette", default: "theme" },
      {
        kind: "slider",
        key: "speed",
        label: "Speed",
        min: 40,
        max: 160,
        step: 10,
        default: 80,
        format: (value) => `${value}ms`,
      },
      {
        kind: "slider",
        key: "gridSize",
        label: "Grid",
        min: 8,
        max: 32,
        step: 2,
        default: 20,
        format: (value) => `${value}²`,
      },
    ],
    resolve: (values, palette) => ({
      fieldColor: palette.colors[0],
      dotColor: palette.colors[2],
      snakeColor: palette.colors[4],
      speed: values.speed,
      gridSize: values.gridSize,
    }),
  },

  "workflow-status": {
    componentName: "WorkflowStatusBadge",
    controls: [
      {
        kind: "segmented",
        key: "variant",
        label: "Variant",
        options: [
          { value: "solid", label: "Solid" },
          { value: "outline", label: "Outline" },
        ],
        default: "solid",
      },
      {
        kind: "segmented",
        key: "size",
        label: "Size",
        options: [
          { value: "default", label: "Default" },
          { value: "sm", label: "Small" },
        ],
        default: "default",
      },
      {
        kind: "toggle",
        key: "iconOnly",
        label: "Icon only",
        description: "Drops the label, keeps it in the a11y tree",
        default: false,
      },
    ],
    // The badge takes a required `status`; the snippet shows the controls only.
    resolve: (values) => ({
      variant: values.variant,
      size: values.size,
      iconOnly: values.iconOnly,
    }),
  },

  "copy-command-block": {
    componentName: "CopyCommandBlock",
    controls: [
      {
        kind: "toggle",
        key: "showTabs",
        label: "Package manager tabs",
        description: "Switcher for npm, pnpm, yarn, and bun",
        default: true,
      },
      {
        kind: "toggle",
        key: "showPrompt",
        label: "Prompt",
        description: "$ before the command",
        default: true,
      },
    ],
    // The demo owns the package-manager commands; the panel drives its chrome.
    resolve: (values) => ({
      showTabs: values.showTabs,
      showPrompt: values.showPrompt,
    }),
  },

  "glyph-card": {
    componentName: "GlyphCard",
    controls: [
      { kind: "palette", key: "accent", label: "Accent", default: "theme" },
      {
        kind: "slider",
        key: "glyphSize",
        label: "Glyph size",
        min: 40,
        max: 110,
        step: 2,
        default: 62,
        format: (value) => String(value),
      },
      {
        kind: "toggle",
        key: "href",
        label: "Link card",
        description: "Wrap the card in an anchor",
        default: false,
      },
    ],
    // Accent uses the strongest stop in the selected ramp. The theme ramp ends
    // in `var(--primary)`, preserving the default preview.
    // The key is the documented prop name, so the copied snippet reads like
    // the props table: off drops href, on resolves to a real URL.
    resolve: (values, palette) => ({
      accent: palette.colors.at(-1) ?? "var(--primary)",
      glyphSize: values.glyphSize,
      href: values.href ? "https://akoder.xyz" : undefined,
    }),
  },

  "infinite-slider": {
    componentName: "InfiniteSlider",
    controls: [
      {
        kind: "slider",
        key: "speed",
        label: "Speed",
        min: 20,
        max: 160,
        step: 10,
        default: 60,
        format: (value) => String(value),
      },
      {
        kind: "slider",
        key: "gap",
        label: "Gap",
        min: 4,
        max: 40,
        step: 2,
        default: 16,
        format: (value) => `${value}px`,
      },
      {
        kind: "toggle",
        key: "reverse",
        label: "Reverse",
        description: "Flip the travel direction",
        default: false,
      },
    ],
    // The demo owns the stack items and the hover slowdown.
    resolve: (values) => ({
      speed: values.speed,
      gap: values.gap,
      reverse: values.reverse,
    }),
  },

  "progress-bars": {
    componentName: "ProgressBars",
    controls: [
      {
        kind: "segmented",
        key: "orientation",
        label: "Orientation",
        options: [
          { value: "vertical", label: "Vertical" },
          { value: "horizontal", label: "Horizontal" },
        ],
        default: "vertical",
      },
      {
        kind: "slider",
        key: "max",
        label: "Max",
        min: 20,
        max: 200,
        step: 10,
        default: 100,
        format: (value) => String(value),
      },
      {
        kind: "slider",
        key: "height",
        label: "Height",
        min: 120,
        max: 360,
        step: 20,
        default: 240,
        format: (value) => `${value}px`,
      },
      {
        kind: "toggle",
        key: "showScale",
        label: "Scale",
        description: "Axis and guide lines",
        default: true,
      },
      {
        kind: "toggle",
        key: "showValues",
        label: "Values",
        description: "Percentage under each bar",
        default: true,
      },
      {
        kind: "toggle",
        key: "showTooltip",
        label: "Tooltips",
        description: "Detail line on hover and focus",
        default: true,
      },
    ],
    // The demo owns the items and renders both fill textures, so the panel
    // drives the chart props the two variants share.
    resolve: (values) => ({
      orientation: values.orientation,
      max: values.max,
      height: values.height,
      showScale: values.showScale,
      showValues: values.showValues,
      showTooltip: values.showTooltip,
    }),
  },

  "progressive-blur": {
    componentName: "ProgressiveBlur",
    controls: [
      {
        kind: "segmented",
        key: "position",
        label: "Edge",
        options: [
          { value: "top", label: "Top" },
          { value: "bottom", label: "Bottom" },
          { value: "both", label: "Both" },
        ],
        default: "bottom",
      },
      {
        kind: "slider",
        key: "height",
        label: "Height",
        min: 10,
        max: 70,
        step: 5,
        default: 45,
        format: (value) => `${value}%`,
      },
    ],
    // The component takes the height as a CSS length string.
    resolve: (values) => ({
      position: values.position,
      height: `${values.height}%`,
    }),
  },

  "project-explorer": {
    componentName: "ProjectExplorer",
    controls: [
      {
        kind: "segmented",
        key: "defaultOpen",
        label: "Open",
        options: [
          { value: "latest", label: "Latest year" },
          { value: "all", label: "All years" },
        ],
        default: "latest",
      },
      {
        kind: "toggle",
        key: "showHoverPreview",
        label: "Hover preview",
        description: "Floating image card on hover",
        default: true,
      },
    ],
    // The demo owns the project data; the heading stays hidden in the preview.
    resolve: (values) => ({
      defaultOpen: values.defaultOpen,
      showHoverPreview: values.showHoverPreview,
    }),
  },

  "interactive-skill-cloud": {
    componentName: "InteractiveSkillCloud",
    controls: [
      {
        kind: "slider",
        key: "height",
        label: "Height",
        min: 240,
        max: 640,
        step: 20,
        default: 420,
        format: (value) => `${value}px`,
      },
      {
        kind: "segmented",
        key: "gravity",
        label: "Gravity",
        options: [
          { value: "1", label: "Pile" },
          { value: "0", label: "Float" },
        ],
        default: "1",
      },
    ],
    // Gravity is a number on the component: 1 piles the pills, 0 floats them.
    resolve: (values) => ({
      height: values.height,
      gravity: Number(values.gravity),
    }),
  },

  "contact-channels": {
    componentName: "ContactChannels",
    controls: [
      {
        kind: "segmented",
        key: "columns",
        label: "Columns",
        options: [
          { value: "1", label: "One" },
          { value: "2", label: "Two" },
          { value: "3", label: "Three" },
        ],
        default: "2",
      },
    ],
    // Columns is a 1 | 2 | 3 union on the component.
    resolve: (values) => ({
      columns: Number(values.columns),
    }),
  },

  "prompt-bar": {
    componentName: "PromptBar",
    controls: [
      { kind: "toggle", key: "disabled", label: "Disabled", default: false },
      {
        kind: "slider",
        key: "maxHeight",
        label: "Maximum input height",
        min: 120,
        max: 360,
        step: 24,
        default: 240,
        format: (value) => `${value}px`,
      },
    ],
    resolve: (values) => ({ disabled: values.disabled, maxHeight: values.maxHeight }),
  },

  "stack-rolodex": {
    componentName: "StackRolodex",
    controls: [
      {
        kind: "slider",
        key: "interval",
        label: "Interval",
        min: 800,
        max: 4000,
        step: 100,
        default: 2000,
        format: (value) => `${(value / 1000).toFixed(1)}s`,
      },
      {
        kind: "slider",
        key: "step",
        label: "Spacing",
        min: 36,
        max: 80,
        step: 2,
        default: 50,
        format: (value) => `${value}px`,
      },
    ],
    resolve: (values) => ({
      interval: values.interval,
      step: values.step,
    }),
  },

  "code-block": {
    componentName: "CodeBlock",
    controls: [
      {
        kind: "segmented",
        key: "language",
        label: "Language",
        options: [
          { value: "tsx", label: "TSX" },
          { value: "ts", label: "TypeScript" },
          { value: "bash", label: "Bash" },
          { value: "json", label: "JSON" },
        ],
        default: "tsx",
      },
      {
        kind: "toggle",
        key: "compact",
        label: "Compact",
        description: "Hide the header and place copy beside the code",
        default: false,
      },
      {
        kind: "toggle",
        key: "filename",
        label: "Filename",
        description: "Show the file name in the header",
        default: true,
      },
    ],
    resolve: (values) => {
      const language = String(values.language);
      const filenames: Record<string, string> = {
        tsx: "user-avatar.tsx",
        ts: "registry.ts",
        bash: "install.sh",
        json: "components.json",
      };
      return {
        language,
        compact: values.compact,
        filename: values.filename && !values.compact ? filenames[language] : undefined,
      };
    },
  },

  "model-picker": {
    componentName: "ModelPicker",
    controls: [
      {
        kind: "segmented",
        key: "size",
        label: "Size",
        options: [
          { value: "default", label: "Default" },
          { value: "sm", label: "Small" },
        ],
        default: "default",
      },
      {
        kind: "segmented",
        key: "side",
        label: "Popover",
        options: [
          { value: "bottom", label: "Bottom" },
          { value: "top", label: "Top" },
          { value: "left", label: "Left" },
          { value: "right", label: "Right" },
        ],
        default: "bottom",
      },
      {
        kind: "segmented",
        key: "align",
        label: "Align",
        options: [
          { value: "start", label: "Start" },
          { value: "center", label: "Center" },
          { value: "end", label: "End" },
        ],
        default: "center",
      },
      {
        kind: "toggle",
        key: "closeOnSelect",
        label: "Close on select",
        description: "Dismiss the popover as soon as a model is picked",
        default: false,
      },
    ],
    resolve: (values) => ({
      size: values.size,
      side: values.side,
      align: values.align,
      closeOnSelect: values.closeOnSelect,
    }),
  },

  "command-palette": {
    componentName: "CommandPalette",
    controls: [
      {
        kind: "toggle",
        key: "recents",
        label: "Recents",
        description: "Show recently picked actions at the top",
        default: true,
      },
      {
        kind: "slider",
        key: "maxRecents",
        label: "Max recents",
        min: 1,
        max: 5,
        step: 1,
        default: 3,
        format: (value) => String(value),
      },
      {
        kind: "segmented",
        key: "placeholder",
        label: "Placeholder",
        options: [
          { value: "Type a command or search…", label: "Default" },
          { value: "Jump to a page or action…", label: "Navigation" },
          { value: "Search workspace commands…", label: "Workspace" },
        ],
        default: "Type a command or search…",
      },
      {
        kind: "toggle",
        key: "disableOnMobile",
        label: "Disable on mobile",
        description: "Ignore triggers below 640px viewports",
        default: false,
      },
    ],
    resolve: (values) => ({
      recents: values.recents,
      maxRecents: values.maxRecents,
      placeholder: values.placeholder,
      disableOnMobile: values.disableOnMobile,
    }),
  },

  "section-rail": {
    componentName: "SectionRail",
    controls: [
      {
        kind: "segmented",
        key: "activeId",
        label: "Active mark",
        options: [
          { value: "auto", label: "Auto" },
          { value: "rail-demo-overview", label: "Overview" },
          { value: "rail-demo-structure", label: "Structure" },
          { value: "rail-demo-behavior", label: "Behavior" },
          { value: "rail-demo-finish", label: "Finish" },
        ],
        default: "auto",
      },
      {
        kind: "slider",
        key: "sectionCount",
        label: "Sections",
        min: 2,
        max: 4,
        step: 1,
        default: 4,
        format: (value) => String(value),
      },
      {
        kind: "toggle",
        key: "richCards",
        label: "Hover cards",
        description: "Show preview cards when hovering marks",
        default: false,
      },
    ],
    omitFromSnippet: ["sectionCount", "richCards"],
    resolve: (values) => {
      const sectionIds = [
        "rail-demo-overview",
        "rail-demo-structure",
        "rail-demo-behavior",
        "rail-demo-finish",
      ];
      const count = Math.max(2, Math.min(sectionIds.length, Number(values.sectionCount)));
      const visibleIds = sectionIds.slice(0, count);
      const rawActive = values.activeId === "auto" ? undefined : String(values.activeId);
      const activeId = rawActive
        ? visibleIds.includes(rawActive)
          ? rawActive
          : visibleIds[visibleIds.length - 1]
        : undefined;
      return {
        variant: "contained",
        activeId,
        sectionCount: count,
        richCards: values.richCards,
      };
    },
  },

  carousel: {
    componentName: "Carousel",
    controls: [
      {
        kind: "slider",
        key: "slideCount",
        label: "Slides",
        min: 2,
        max: 4,
        step: 1,
        default: 3,
        format: (value) => String(value),
      },
      {
        kind: "toggle",
        key: "showDescriptions",
        label: "Descriptions",
        description: "Show subtitle copy under each slide heading",
        default: true,
      },
      {
        kind: "segmented",
        key: "className",
        label: "Width",
        options: [
          { value: "max-w-sm", label: "Compact" },
          { value: "max-w-xl", label: "Default" },
          { value: "max-w-full", label: "Full" },
        ],
        default: "max-w-xl",
      },
    ],
    omitFromSnippet: ["slideCount", "showDescriptions"],
    resolve: (values) => ({
      ariaLabel: "Product operations carousel",
      className: values.className,
      slideCount: values.slideCount,
      showDescriptions: values.showDescriptions,
    }),
  },

  "mode-toggler": {
    componentName: "ModeToggler",
    controls: [
      {
        kind: "toggle",
        key: "audioSrc",
        label: "Click sound",
        description: "Play switch audio when toggling theme",
        default: false,
      },
      {
        kind: "slider",
        key: "audioDelay",
        label: "Audio delay",
        min: 0,
        max: 500,
        step: 50,
        default: 200,
        format: (value) => `${value}ms`,
      },
      {
        kind: "segmented",
        key: "className",
        label: "Shape",
        options: [
          { value: "default", label: "Default" },
          { value: "rounded-full", label: "Round" },
          { value: "border-0 shadow-none", label: "Borderless" },
        ],
        default: "default",
      },
    ],
    resolve: (values) => ({
      audioSrc: values.audioSrc ? "/switch.mp3" : undefined,
      audioDelay: values.audioDelay,
      className: values.className === "default" ? undefined : values.className,
    }),
  },
};

export function getPlayground(id: string): PlaygroundSchema | undefined {
  return PLAYGROUNDS[id];
}

/** Starting values for a schema, one entry per control. */
export function getPlaygroundDefaults(schema: PlaygroundSchema): PlaygroundValues {
  return Object.fromEntries(
    schema.controls.map((control) => [control.key, control.default]),
  );
}

/** Resolved props for a schema, with the palette lookup folded in. */
export function resolvePlaygroundProps(
  schema: PlaygroundSchema,
  values: PlaygroundValues,
): Record<string, unknown> {
  const paletteId = schema.controls.find((control) => control.kind === "palette");
  return schema.resolve(
    values,
    findPalette(paletteId ? String(values[paletteId.key]) : FALLBACK_PALETTE.id),
  );
}

function formatSnippetValue(value: unknown): string {
  if (Array.isArray(value)) {
    return `{[${value.map((item) => `"${String(item)}"`).join(", ")}]}`;
  }
  if (typeof value === "string") return `"${value}"`;
  return `{${String(value)}}`;
}

/**
 * Renders the current values as a JSX props fragment, e.g.
 * `<Snake speed={80} gridSize={20} />`. Props the demo owns are skipped.
 */
export function buildPlaygroundSnippet(
  schema: PlaygroundSchema,
  values: PlaygroundValues,
): string {
  const resolved = resolvePlaygroundProps(schema, values);
  const omitted = new Set(schema.omitFromSnippet ?? []);
  const lines = Object.entries(resolved)
    .filter(([key, value]) => value !== undefined && !omitted.has(key))
    .map(([key, value]) => `  ${key}=${formatSnippetValue(value)}`);

  return `<${schema.componentName}\n${lines.join("\n")}\n/>`;
}

/** Whether the current values are still the schema defaults. */
export function isPlaygroundDefault(
  schema: PlaygroundSchema,
  values: PlaygroundValues,
): boolean {
  const defaults = getPlaygroundDefaults(schema);
  return schema.controls.every(
    (control) => values[control.key] === defaults[control.key],
  );
}
