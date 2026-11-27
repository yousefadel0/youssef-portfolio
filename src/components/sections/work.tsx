import Link from "next/link";
import { ProjectLinks } from "@/components/case-study/project-links";
import { isPhoneFirst, ProjectComposite, ProjectScreen } from "@/components/case-study/project-mockup";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { SplitText } from "@/components/motion/split-text";
import { ArrowIcon, ArrowUpRightIcon } from "@/components/ui/icons";
import { SectionLabel } from "@/components/ui/section-label";
import type { ProjectSlug } from "@/config/site";
import type { Dictionary } from "@/content/copy";
import { projectLinks, projects } from "@/content/projects";
import { href, type Locale } from "@/lib/i18n";
import { pad } from "@/lib/utils";

/** The builds that get a full-screen panel on the home page; the rest sit in a compact grid below. */
const featured: ProjectSlug[] = ["sufra", "maison-ember", "atlas-console"];

export const Work = ({ locale, t }: { locale: Locale; t: Dictionary }) => {
  const big = featured.map((slug) => projects.find((p) => p.slug === slug)!);
  const rest = projects.filter((p) => !featured.includes(p.slug));

  return (
    <section id="work" aria-labelledby="work-title" className="relative scroll-mt-16">
      <div className="shell py-24 md:py-32">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:col-span-8">
            <SectionLabel index={1}>{t.work.label}</SectionLabel>
            <SplitText id="work-title" lines={t.work.title} className="display mt-6 text-[clamp(3rem,8.5vw,8.5rem)]" />
          </div>
          <Reveal delay={120} className="md:col-span-4 md:self-end">
            <p className="max-w-md text-[1.08rem] leading-relaxed text-smoke">{t.work.note}</p>
          </Reveal>
        </div>
      </div>

      <ol>
        {big.map((p, i) => {
          const c = p.copy[locale];
          return (
            <li
              key={p.slug}
              className="cv-auto relative [contain-intrinsic-size:auto_100svh] lg:sticky lg:top-0 lg:min-h-[100svh]"
              style={{ background: p.theme.bg, color: p.theme.fg, zIndex: i + 1 }}
            >
              <article aria-labelledby={`work-${p.slug}`} className="group shell grid gap-10 py-16 md:py-24 lg:min-h-[100svh] lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-20">
                <div className="lg:col-span-5">
                  <div className="flex items-center justify-between gap-4">
                    <span className="label tabular" style={{ color: p.theme.muted }}>
                      {pad(i + 1)} · {c.type}
                    </span>
                    <span className="label border px-2 py-1" style={{ borderColor: `${p.theme.fg}55` }}>
                      {t.work.portfolioBuild}
                    </span>
                  </div>
                  <h3 id={`work-${p.slug}`} className="display mt-8 text-[clamp(3.2rem,8vw,7.5rem)] ar:leading-[1]" dir="ltr">
                    <span className="block w-fit max-w-full rtl:ms-auto">{p.name}</span>
                  </h3>
                  <p className="headline mt-5 max-w-[18ch] text-[clamp(1.5rem,2.6vw,2.25rem)] ar:leading-[1.35]">{c.tagline}</p>
                  <p className="mt-5 max-w-md text-[1.02rem] leading-relaxed" style={{ color: p.theme.muted }}>
                    {c.summary}
                  </p>
                  <ProjectLinks project={p} locale={locale} t={t} className="mt-9" />
                </div>

                <Link href={href(locale, `/work/${p.slug}`)} data-cursor="view" tabIndex={-1} aria-hidden className="relative block lg:col-span-7">
                  <Reveal variant="clip">
                    <Parallax speed={10}>
                      <ProjectComposite slug={p.slug} className={isPhoneFirst(p.slug) ? "mx-auto max-w-[34rem]" : undefined} />
                    </Parallax>
                  </Reveal>
                </Link>
              </article>
            </li>
          );
        })}
      </ol>

      {/* The other builds: one card each, in their own colors */}
      <div className="shell relative z-10 bg-paper py-20 md:py-28">
        <p className="label mb-8 text-smoke">{t.work.moreLabel}</p>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {rest.map((p, i) => {
            const c = p.copy[locale];
            const { liveUrl } = projectLinks(p.slug);
            const demoHref = liveUrl || href(locale, `/demo/${p.slug}`);
            return (
              <Reveal as="li" key={p.slug} delay={i * 80}>
                <article aria-labelledby={`more-${p.slug}`} className="group flex h-full flex-col" style={{ background: p.theme.bg, color: p.theme.fg }}>
                  <Link href={href(locale, `/work/${p.slug}`)} data-cursor="view" tabIndex={-1} aria-hidden className="block h-56 overflow-hidden px-6 pt-6">
                    <div className="transition-transform duration-700 ease-expo group-hover:-translate-y-1.5 group-hover:scale-[1.02]">
                      {isPhoneFirst(p.slug) ? (
                        <ProjectScreen slug={p.slug} view="primary" className="mx-auto max-w-[10.5rem]" />
                      ) : (
                        <ProjectScreen slug={p.slug} view="primary" />
                      )}
                    </div>
                  </Link>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="label" style={{ color: p.theme.muted }}>
                      {c.type}
                    </p>
                    <h3 id={`more-${p.slug}`} className="headline mt-2 text-[1.9rem]" dir="ltr">
                      <span className="block w-fit rtl:ms-auto">{p.name}</span>
                    </h3>
                    <p className="mt-2 leading-snug" style={{ color: p.theme.muted }}>
                      {c.tagline}
                    </p>
                    <div className="mt-auto flex flex-wrap gap-x-5 gap-y-2 pt-6 text-[0.95rem] font-medium">
                      <Link href={href(locale, `/work/${p.slug}`)} className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline">
                        {t.work.caseStudy}
                        <ArrowIcon size={15} />
                      </Link>
                      <a
                        href={demoHref}
                        {...(liveUrl ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
                      >
                        {t.work.tryDemo}
                        <ArrowUpRightIcon size={15} />
                      </a>
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
};
