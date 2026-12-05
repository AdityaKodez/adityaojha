## Usage

```tsx
import { WorkflowStatusBadge } from "@/components/ui/workflow-status";

export function DeploymentState() {
  return <WorkflowStatusBadge status="success" />;
}
```

The component ships six primary semantic states: `success` ("Successful"), `refreshed` ("Refreshed"), `submitted` ("Submitted"), `failed` ("Failure"), `alert` ("Alert"), and `unknown` ("Unknown"). It also includes legacy workflow states (`pending`, `in-progress`, `in-review`, and `expired`) for existing integrations.

## Variants

Switch between the crisp `outline` pill (default) and the glossy `solid` pill with `variant`.

```tsx
<WorkflowStatusBadge status="success" variant="outline" />
<WorkflowStatusBadge status="success" variant="solid" />
```

## Custom labels

Use `label` when the state needs product-specific language. The semantic colour and glyph remain tied to the selected state.

```tsx
<WorkflowStatusBadge status="alert" label="Awaiting approval" />
```

## Compact size

Use `size="sm"` to reduce the badge height, ring weight, spacing, text, and icon size in dense layouts.

```tsx
<WorkflowStatusBadge status="refreshed" size="sm" />
<WorkflowStatusBadge status="refreshed" variant="solid" size="sm" />
```

## Icon only

For dense interfaces, render the icon-only form. It works with either variant and size. The state label stays in the accessibility tree as visually hidden text, so screen readers still announce it and no `aria-label` is needed.

```tsx
<WorkflowStatusBadge status="success" iconOnly />
<WorkflowStatusBadge status="success" variant="solid" iconOnly size="sm" />
```

## Custom states

Pass any status string and provide an icon and colour classes for product-specific states. If `label` is omitted, values such as `awaiting_payment` are displayed as "Awaiting payment".

```tsx
import { Ban, PackageCheck } from "lucide-react";

<WorkflowStatusBadge
  status="queued"
  label="Queued for release"
  icon={PackageCheck}
  colorClassName="bg-cyan-500/10 text-cyan-700 ring-cyan-500/35 dark:text-cyan-300"
/>

<WorkflowStatusBadge
  status="cancelled"
  variant="solid"
  icon={Ban}
  colorClassName="bg-gradient-to-b from-slate-600 to-slate-800 text-white"
/>
```

The exported `workflowStatusPresentations` map is available when filters, menus, or other UI need to reuse the built-in presentation metadata.

## Status labels

`getWorkflowStatusLabel` returns the default or inferred label for a state, so filters and legends beside the badge can reuse the same copy instead of duplicating it.

```tsx
import { getWorkflowStatusLabel, workflowStatuses } from "@/components/ui/workflow-status";

const options = workflowStatuses.map((status) => ({
  value: status,
  label: getWorkflowStatusLabel(status),
}));
```

## Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `status` | `WorkflowStatusValue` | required | Selects a built-in state or identifies a custom state. |
| `variant` | `"outline" \| "solid"` | `"outline"` | Switches between the outlined pill and the glossy solid pill. |
| `label` | `string` | state label | Replaces the visible and accessible label. |
| `icon` | `WorkflowStatusIcon` | state icon | Replaces the built-in cutout SVG glyph. Accepts any SVG component or Lucide icon. |
| `colorClassName` | `string` | state colours | Replaces the badge surface, ring, shadow, and foreground colour classes. |
| `iconClassName` | `string` | | Adds classes to the icon without changing the badge. |
| `size` | `"sm" \| "default"` | `"default"` | Reduces the badge and icon footprint when set to `"sm"`. |
| `iconOnly` | `boolean` | `false` | Renders a circular badge without visible text. |
| `className` | `string` | | Extra classes for placement and spacing. |

## Notes & features

- **Self-contained glyphs.** Built-in states use inline `evenodd` cutout SVG glyphs, so no icon library is required unless you pass a custom `icon`.
- **Outline and solid treatments.** Both variants pair a distinct silhouette, semantic palette, and accessible label so users never have to decode colour alone.
- **No wrapper.** The component only renders the badge. Use a list, table, or card around it according to your layout.
- **Accessible by default.** The icon is decorative and the visible label carries the state. Icon-only badges keep that label as visually hidden text rather than an `aria-label`, which is not reliably exposed on a generic element.
- **Predictable overrides.** Colour overrides are explicit through `colorClassName`; layout overrides remain in `className`. Both merge through `tailwind-merge`.
