"use client";

import { useState } from "react";
import {
  defaultModelProviders,
  ModelPicker,
  type ModelPickerProps,
} from "@/components/ui/model-picker";

/**
 * The panel drives the trigger size, popover side and alignment, and the
 * close-on-select behavior; the provider list and selected model stay owned
 * by the demo.
 */
export function ModelPickerDemo({
  side = "bottom",
  align = "center",
  closeOnSelect = false,
  size = "default",
}: Partial<ModelPickerProps> = {}) {
  const [modelId, setModelId] = useState("grok-4.6");

  return (
    <div className="flex min-h-[460px] w-full items-start justify-center pb-12 pt-8">
      <ModelPicker
        providers={defaultModelProviders}
        value={modelId}
        onValueChange={(id) => setModelId(id)}
        side={side}
        align={align}
        closeOnSelect={closeOnSelect}
        size={size}
        defaultOpen={true}
      />
    </div>
  );
}

export default ModelPickerDemo;
