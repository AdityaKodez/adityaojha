## Usage

```tsx
import { PressButton } from "@/components/ui/press-button";

export function PublishAction() {
  return <PressButton type="submit" variant="push">Publish</PressButton>;
}
```

## Loading and success

Pass the state of your action to `state`. Loading keeps the label width while the spinner rotates into view. Success reveals a checkmark and resizes to the confirmation text.

```tsx
"use client";

import { useState } from "react";
import { PressButton, type PressButtonProps } from "@/components/ui/press-button";

export function SaveAction({ save }: { save: () => Promise<void> }) {
  const [state, setState] = useState<NonNullable<PressButtonProps["state"]>>("idle");
  const [message, setMessage] = useState("");

  async function handleSave() {
    setState("loading");
    setMessage("Saving changes");
    try {
      await save();
      setState("success");
      setMessage("Saved");
    } catch {
      setState("idle");
      setMessage("Could not save. Try again.");
    }
  }

  return (
    <>
      <PressButton state={state} onClick={handleSave}>
        Save changes
      </PressButton>
      <p role="status">{message}</p>
    </>
  );
}
```

## Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `children` | `ReactNode` | required | Idle label or icon. |
| `state` | `"idle" · "loading" · "success"` | `"idle"` | Set this from your action. Loading blocks further activation and keeps keyboard focus. |
| `successLabel` | `string` | `"Saved"` | Confirmation text beside the checkmark. |
| `variant` | `"default" · "secondary" · "outline" · "destructive" · "ghost" · "link" · "push"` | `"default"` | Push has a deeper lower edge that compresses on press. |
| `size` | `"xs" · "sm" · "default" · "lg" · "icon"` | `"lg"` | Icon uses a square face. Supply an accessible name with `aria-label`. |
| `flat` | `boolean` | `false` | Removes the bevel and drop shadow. |
| `rounded` | `boolean` | `false` | Uses a pill silhouette. |
| `disabled` | `boolean` | `false` | Disables the native button. |
| `type` | `"button" · "submit" · "reset"` | `"button"` | Sets the native button type. |

Native button props, including `ref`, `className` and `onClick`, pass through. Reduced motion switches states immediately and holds the spinner still.
