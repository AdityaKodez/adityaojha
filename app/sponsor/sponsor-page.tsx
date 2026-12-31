import { sponsorPageConfig, sponsorTiers } from "@/config/sponsors";
import { SponsorCta, SupportLinks } from "./sponsor-cta";

function SponsorList({
  heading,
  items,
}: {
  heading: string;
  items: { label: string; description: string }[];
}) {
  return (
    <section>
      <h2 className="mb-5 text-xl font-medium">{heading}</h2>
      <ol className="list-decimal space-y-5 pl-6 marker:text-muted-foreground">
        {items.map(({ label, description }) => (
          <li key={label} className="pl-2">
            <p className="font-normal">{label}</p>
            <p className="text-muted-foreground">{description}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function SponsorPage() {
  const { title, tagline, description, whyHeading, why, stepsHeading, steps } =
    sponsorPageConfig;
  const seatPrice =
    sponsorTiers.find((tier) => tier.enabled !== false)?.price ?? 5;

  return (
    <article className="max-w-prose space-y-12 text-lg">
      <header className="space-y-5">
        <h1 className="text-2xl font-medium tracking-tight">{title}</h1>
        <div>
          <p className="font-normal">{tagline}</p>
          <p className="mt-2 text-muted-foreground">{description}</p>
        </div>
        <SponsorCta seatPrice={seatPrice} />
        <p className="text-base text-muted-foreground">
          One payment, no subscription.
        </p>
      </header>
      <SponsorList heading={whyHeading} items={why} />
      <SponsorList heading={stepsHeading} items={steps} />
      <SupportLinks />
    </article>
  );
}
