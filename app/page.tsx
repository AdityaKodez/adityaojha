import { SiteFrame } from "@/components/frame/site-frame";
import { ProjectGrid } from "@/components/work/project-grid";

export const revalidate = 900;

export default function Home() {
  return (
    <SiteFrame variant="home">
      <ProjectGrid />
    </SiteFrame>
  );
}
