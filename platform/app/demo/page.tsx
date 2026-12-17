import Link from "next/link";
import { PublicShell } from "@/components/Shell";
import { isDemoMode } from "@/lib/demo/mode";

// Rendered per request so the "try it" links only show when demo mode is on.
export const dynamic = "force-dynamic";

const MAYA = "de30b002-0000-4000-8000-000000000001";
const AISHA = "de30b002-0000-4000-8000-000000000003";

const steps: Array<{ title: string; copy: string; href?: string; cta?: string }> = [
  {
    title: "1. Scan the badge",
    copy: "Maya, an example barista, wears a small badge. A customer scans it with their phone camera, or taps their phone on it. No app, no sign-up.",
    href: `/tip/${MAYA}`,
    cta: "Open Maya's page"
  },
  {
    title: "2. Write a note",
    copy: "The customer thanks Maya in their own words. Tap-to-add ideas help them start, and staff can share a dream they're working toward, like Aisha's bakery.",
    href: `/tip/${AISHA}`,
    cta: "See Aisha's dream"
  },
  {
    title: "3. A tip only if they choose",
    copy: "Nothing is pre-selected and there's no prompt. A note can be sent on its own. If they add a tip, it's paid to the venue's own account and reaches Maya in full through payroll."
  },
  {
    title: "4. Maya keeps her thanks",
    copy: "Maya sees every note on her own page, and can keep the ones that mean most to her. Only she can see which notes she keeps.",
    href: "/staff",
    cta: "See Maya's page"
  },
  {
    title: "5. The owner hears it too",
    copy: "Each week the owner gets a short summary of what customers thanked each person for. Something to read out at the team meeting. No rankings, ever.",
    href: "/admin/summary",
    cta: "See this week's summary"
  }
];

export default function DemoPage() {
  const demo = isDemoMode();
  return (
    <PublicShell>
      <section className="mx-auto max-w-5xl px-5 py-10">
        <p className="text-sm font-semibold text-coral-deep">How it works</p>
        <h1 className="mt-2 text-4xl font-bold">Thank the person, not the till</h1>
        <p className="mt-3 max-w-2xl leading-7 text-ink/70">
          A customer thanks the person who served them, in their own words. A tip is up to them.
        </p>
        <ol className="mt-8 grid gap-4 md:grid-cols-2">
          {steps.map((step) => (
            <li key={step.title} className="rounded-md border border-ink/10 bg-white p-5">
              <p className="text-xl font-semibold">{step.title}</p>
              <p className="mt-2 leading-7 text-ink/70">{step.copy}</p>
              {demo && step.href && (
                <Link href={step.href} className="mt-3 inline-block font-medium text-coral-deep underline underline-offset-4">
                  {step.cta}
                </Link>
              )}
            </li>
          ))}
        </ol>
        <div className="mt-8 rounded-md border border-ink/10 bg-white p-5">
          <p className="text-sm text-ink/60">An example thank-you</p>
          <blockquote className="mt-3 text-lg leading-8">&ldquo;So patient with my mum&apos;s order. You made her day.&rdquo;</blockquote>
          <p className="mt-2 text-sm text-ink/60">To Maya, Barista · No tip added · Example only</p>
        </div>
      </section>
    </PublicShell>
  );
}
