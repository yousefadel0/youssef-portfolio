import { Reveal } from "@/components/motion/reveal";
import { SplitText } from "@/components/motion/split-text";
import { ButtonLink } from "@/components/ui/button";
import { Logomark } from "@/components/ui/logo";
import { SectionLabel } from "@/components/ui/section-label";
import type { Dictionary } from "@/content/copy";
import { href, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const About = ({ locale, t }: { locale: Locale; t: Dictionary }) => (
  <section id="about" aria-labelledby="about-title" className="cv-auto relative scroll-mt-16 overflow-hidden bg-nile py-24 text-bone md:py-32">
    <div className="shell">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SectionLabel index={4} className="text-bone/70">
            {t.about.label}
          </SectionLabel>
          <SplitText id="about-title" lines={t.about.title} className="display mt-6 text-[clamp(3.4rem,10vw,10rem)]" lineClassNames={[undefined, "text-kiln"]} />
        </div>
        <Reveal className="self-end lg:col-span-5" delay={100}>
          <div className="flex items-start gap-5">
            <Logomark size={56} inverse className="shrink-0" />
            <div>
              <p className="headline text-[clamp(1.4rem,2.2vw,2rem)] ar:leading-[1.5]">{t.about.lead}</p>
              <p className="mt-6 text-[1.05rem] leading-relaxed text-bone/85">{t.about.story}</p>
            </div>
          </div>
        </Reveal>
      </div>

      {/* Timeline */}
      <div className="mt-20 md:mt-28">
        <p className="label mb-8 text-bone/70">{t.about.timelineLabel}</p>
        <ol className="relative grid gap-0 border-t border-line-light sm:grid-cols-2 lg:grid-cols-5">
          {t.about.timeline.map((m, i) => (
            <Reveal as="li" key={m.year} delay={i * 70} className="relative border-b border-line-light py-6 pe-6 lg:border-e lg:border-b-0 lg:last:border-e-0">
              <span aria-hidden className={cn("absolute -top-[5px] start-0 size-2.5", i === t.about.timeline.length - 1 ? "bg-kiln" : "bg-bone")} />
              <p className={cn("headline tabular text-[clamp(2rem,3vw,2.75rem)]", i === t.about.timeline.length - 1 && "text-kiln")}>{m.year}</p>
              <p className="mt-3 font-medium">{m.title}</p>
              <p className="mt-1.5 text-[0.92rem] leading-snug text-bone/70">{m.text}</p>
            </Reveal>
          ))}
        </ol>
      </div>

      <ButtonLink href={href(locale, "/cv")} variant="line-light" icon="download" className="mt-12">
        {t.about.cvLink}
      </ButtonLink>
    </div>
  </section>
);
