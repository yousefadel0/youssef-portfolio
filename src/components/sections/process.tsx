import { Reveal } from "@/components/motion/reveal";
import { SplitText } from "@/components/motion/split-text";
import { SectionLabel } from "@/components/ui/section-label";
import { pad } from "@/lib/utils";

type Step = { name: string; time: string; text: string; get: string };
type Props = { label: string; title: string[]; intro: string; youGet: string; steps: Step[] };

/** Six steps as a grid: three across on large screens, two on tablets, one on phones. No scroll pinning. */
export const Process = ({ label, title, intro, youGet, steps }: Props) => (
  <section id="process" aria-labelledby="process-title" className="relative scroll-mt-16 bg-kiln py-24 text-ink md:py-32">
    <div className="shell">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SectionLabel index={3}>{label}</SectionLabel>
          <SplitText id="process-title" lines={title} className="display mt-6 text-[clamp(3rem,7.5vw,7.5rem)]" />
        </div>
        <p className="max-w-md self-end text-[1.08rem] leading-relaxed lg:col-span-4 lg:col-start-9">{intro}</p>
      </div>

      <ol className="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:mt-20 lg:grid-cols-3">
        {steps.map((s, i) => (
          <Reveal as="li" key={s.name} delay={(i % 3) * 90} className="border-t-2 border-ink pt-5">
            <div className="flex items-baseline justify-between gap-4">
              <span className="display tabular text-[clamp(2.6rem,4vw,3.6rem)] leading-none">{pad(i + 1)}</span>
              <span className="label">{s.time}</span>
            </div>
            <h3 className="headline mt-4 text-[clamp(1.6rem,2.2vw,2.2rem)]">{s.name}</h3>
            <p className="mt-2 max-w-sm leading-relaxed">{s.text}</p>
            <p className="mt-4 inline-flex items-center gap-2 bg-ink px-3 py-2 text-[0.9rem] text-bone">
              <span className="label text-kiln">{youGet}</span>
              {s.get}
            </p>
          </Reveal>
        ))}
      </ol>
    </div>
  </section>
);
