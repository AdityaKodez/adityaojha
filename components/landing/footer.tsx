import { Suspense } from "react";
import dynamic from "next/dynamic";
import { VisitorCounter } from "@/components/landing/visitor-counter";
import { VisitorCounterSkeleton } from "@/components/skeletons/visitor-counter-skeleton";

const FooterScene = dynamic(() =>
  import("@/components/landing/footer-scene").then((mod) => mod.FooterScene),
);

export function Footer({ staticCount = false }: { staticCount?: boolean }) {
  return (
    <FooterScene>
      <Suspense fallback={<VisitorCounterSkeleton />}>
        <VisitorCounter staticCount={staticCount} />
      </Suspense>
    </FooterScene>
  );
}
