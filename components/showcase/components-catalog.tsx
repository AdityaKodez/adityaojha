import type { ComponentDoc } from "@/config/types";
import { ComponentCard } from "@/components/showcase/component-card";

interface ComponentsCatalogProps {
  components: ComponentDoc[];
}

/**
 * The live card grid. Two columns once the letter frame leaves enough room
 * (1080px), a single column below that.
 */
export function ComponentsCatalog({ components }: ComponentsCatalogProps) {
  return (
    <div className="grid grid-cols-1 gap-5 min-[1080px]:grid-cols-2">
      {components.map((component) => (
        <ComponentCard key={component.id} component={component} />
      ))}
    </div>
  );
}
