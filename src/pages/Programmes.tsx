import {
  ButtonLink,
  Container,
  CtaBand,
  Fact,
  FactGrid,
  FactList,
  FactRow,
  Heading,
  PageIntro,
  Photo,
  RuledList,
  RuledRow,
  Section,
  SiteLayout,
  SmartLink,
  TextLink,
} from "@/components/site";
import {
  FEATURED_PROGRAMMES,
  PROGRAMMES,
  TRACKS,
  programmesInTrack,
  type Programme,
  type Track,
} from "@/data/programmes";
import { SITE_FACTS } from "@/data/site-facts";
import { VENUE } from "@/data/venue";
import workshopList from "@/data/workshop-list.json";
import { useOGMeta } from "@/hooks/useOGMeta";
import { jsonLd } from "@/lib/json-ld";
import { PAGE_OG_CONFIGS } from "@/lib/og-meta";

const RESIDENTIAL_ENQUIRY = "/contact?type=residential";
const enquiryFor = (p: Programme) =>
  `/contact?type=${p.slug === "securing-ai-agents" ? "agent-security" : "residential"}&programme=${p.slug}`;
const anchorTo = (p: Programme) => `/programmes#${p.slug}`;

const inlineLink =
  "text-dlm-fg underline decoration-dlm-hairline2 underline-offset-4 hover:decoration-dlm-bright";

const STEPS = [
  {
    title: "Send us the problem",
    text: "A few lines about your team and what you want to build. A programme name helps, but you do not need one.",
  },
  {
    title: "We scope it on a call",
    text: "We agree the content, the people and the length, and combine programmes where that fits. Then you get a price.",
  },
  {
    title: "You come and build it",
    text: "One to three days at the house, working on your own project with Dr John O'Hare and the specialists it needs.",
  },
];

// Course list for search engines, from the same data as the visible catalogue.
const COURSES_JSON_LD = jsonLd({
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: PROGRAMMES.map((p, i) => ({
    "@type": "ListItem",
    position: i + 1,
    item: {
      "@type": "Course",
      name: p.title,
      description: p.description,
      url: `https://dreamlab-ai.com/programmes/#${p.slug}`,
      provider: { "@type": "Organization", name: "dreamlab AI Consulting Ltd", sameAs: "https://dreamlab-ai.com/" },
      offers: {
        "@type": "Offer",
        category: "Paid",
        availability: "https://schema.org/InStock",
        description: SITE_FACTS.pricingNote,
      },
      hasCourseInstance: {
        "@type": "CourseInstance",
        courseMode: "Onsite",
        courseWorkload: p.duration,
        location: {
          "@type": "Place",
          name: "dreamlab, Lake District",
          address: { "@type": "PostalAddress", addressRegion: "Cumbria", addressCountry: "GB" },
        },
      },
    },
  })),
});

/** A featured programme, set out in full. */
const FeaturedProgramme = ({ programme: p }: { programme: Programme }) => (
  <article
    id={p.slug}
    aria-labelledby={`${p.slug}-title`}
    className="border-t border-dlm-hairline2 pb-section pt-8 last:pb-0"
  >
    <Heading level={3} size={2} id={`${p.slug}-title`}>
      {p.title}
    </Heading>
    <p className="mt-4 max-w-measure text-pretty text-lede text-dlm-fg">{p.summary}</p>
    <p className="mt-4 max-w-measure text-pretty">{p.description}</p>
    <FactList className="mt-8">
      <FactRow label="Length">{p.duration}</FactRow>
      <FactRow label="Group">{p.format}</FactRow>
      <FactRow label="You leave with">
        <ul className="space-y-1">
          {p.outcomes.map((outcome) => (
            <li key={outcome}>{outcome}</li>
          ))}
        </ul>
      </FactRow>
      <FactRow label="Led by">{p.instructors}</FactRow>
    </FactList>
    <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-7">
      <ButtonLink to={enquiryFor(p)} aria-label={`Request a call about ${p.title}`}>
        Request a call
      </ButtonLink>
      {p.slug === "securing-ai-agents" && <TextLink to="/agent-security">How agent security works</TextLink>}
    </div>
  </article>
);

/**
 * One track. Each programme is set out once on the page, under its first
 * category; featured ones and those from other tracks are linked from here.
 */
const TrackGroup = ({ track }: { track: Track }) => {
  const all = programmesInTrack(track.id);
  const own = all.filter((p) => p.categories[0] === track.id);
  const related = all.filter((p) => p.categories[0] !== track.id);

  return (
    <section
      id={track.id}
      aria-labelledby={`${track.id}-title`}
      className="grid gap-y-8 border-t border-dlm-hairline2 pt-8 lg:grid-cols-12 lg:gap-x-12"
    >
      <div className="lg:sticky lg:top-[calc(var(--dlm-header-h)+2.5rem)] lg:col-span-4 lg:self-start">
        <Heading level={3} id={`${track.id}-title`}>
          {track.title}
        </Heading>
        <p className="mt-3 max-w-measure text-pretty">{track.value}</p>
      </div>
      <div className="min-w-0 lg:col-span-8">
        <RuledList className="lg:[&>li:first-child]:border-t-0 lg:[&>li:first-child]:pt-0">
          {own.map((p) =>
            p.featured ? (
              <RuledRow key={p.slug} as="h4" title={p.title} to={anchorTo(p)} meta="Described above">
                {p.summary}
              </RuledRow>
            ) : (
              <RuledRow
                key={p.slug}
                id={p.slug}
                as="h4"
                title={p.title}
                meta={
                  <>
                    {p.duration}
                    <br />
                    {p.format}
                    <br />
                    <TextLink
                      to={enquiryFor(p)}
                      className="mt-1 font-sans"
                      aria-label={`Request a call about ${p.title}`}
                    >
                      Request a call
                    </TextLink>
                  </>
                }
              >
                <p>{p.description}</p>
                <dl className="mt-4 space-y-1.5 text-small">
                  <div>
                    <dt className="inline text-dlm-muted">You leave with: </dt>
                    <dd className="inline">{p.outcomes.join("\u00a0· ")}</dd>
                  </div>
                  <div>
                    <dt className="inline text-dlm-muted">People: </dt>
                    <dd className="inline">{p.instructors}</dd>
                  </div>
                </dl>
              </RuledRow>
            ),
          )}
        </RuledList>
        {related.length > 0 && (
          <p className="mt-5 max-w-measure text-pretty text-small text-dlm-muted">
            Also relevant:{" "}
            {related.map((p, i) => (
              <span key={p.slug}>
                {i > 0 && ", "}
                <SmartLink to={anchorTo(p)} className={inlineLink}>
                  {p.title}
                </SmartLink>
              </span>
            ))}
            .
          </p>
        )}
      </div>
    </section>
  );
};

const Programmes = () => {
  useOGMeta(PAGE_OG_CONFIGS.programmes);

  return (
    <SiteLayout>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: COURSES_JSON_LD }} />

      <PageIntro
        eyebrow="Programmes"
        title="Pick a starting point. We build the days around your problem."
        lede={`There are ${SITE_FACTS.programmes} programmes, and none of them is a fixed course. Your team works on its own project, led by Dr John O'Hare, with specialists joining where the problem needs them.`}
        aside={
          <Photo
            {...VENUE.lounge}
            priority
            sizes="(min-width: 1440px) 32rem, (min-width: 1024px) 38vw, 92vw"
            crop="aspect-[3/2] lg:aspect-[4/5] lg:max-h-[34rem]"
            caption={`The main room at ${SITE_FACTS.house}, where teams stay`}
          />
        }
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-7">
          <ButtonLink to={RESIDENTIAL_ENQUIRY}>Request a call</ButtonLink>
          <TextLink to="/programmes#specialist-topics">Specialist topics</TextLink>
        </div>
      </PageIntro>

      <section aria-label="Key facts">
        <Container>
          {/* The next section's hairline closes the grid. */}
          <FactGrid className="border-b-0">
            <Fact label="Length" value={SITE_FACTS.residentialDays} note="residential" />
            <Fact label="Team" value={`Up to ${SITE_FACTS.teamMax}`} note="more on some programmes" />
            <Fact label="Price from" value={SITE_FACTS.priceResidentialFrom} note={SITE_FACTS.priceResidentialUnit} />
            <Fact label="Build sprint from" value={SITE_FACTS.priceSprintFrom} note="one day, one problem" />
          </FactGrid>
        </Container>
      </section>

      <Section
        aria-labelledby="featured"
        side={
          <>
            <Heading id="featured">Start with AI agents</Heading>
            <p className="mt-4 max-w-measure text-pretty">
              How to build them, how to secure them, and where they fit in your organisation.
            </p>
            <nav aria-label="Featured programmes" className="mt-6">
              <ul className="border-b border-dlm-hairline">
                {FEATURED_PROGRAMMES.map((p) => (
                  <li key={p.slug} className="border-t border-dlm-hairline">
                    <SmartLink
                      to={anchorTo(p)}
                      className="flex min-h-11 items-center py-2 text-small text-dlm-fg transition-colors hover:text-dlm-bright"
                    >
                      {p.title}
                    </SmartLink>
                  </li>
                ))}
              </ul>
            </nav>
          </>
        }
      >
        {FEATURED_PROGRAMMES.map((p) => (
          <FeaturedProgramme key={p.slug} programme={p} />
        ))}
      </Section>

      <Section id="specialist-topics" aria-labelledby="specialist-title">
        <div className="grid gap-y-5 lg:grid-cols-12 lg:items-end lg:gap-x-12">
          <Heading id="specialist-title" className="lg:col-span-7">
            Specialist topics on request
          </Heading>
          <p className="max-w-measure text-pretty lg:col-span-5">
            The other {PROGRAMMES.length - FEATURED_PROGRAMMES.length} programmes, grouped by what you want to do. Each
            is arranged with the people named, and can be combined with another.
          </p>
        </div>
        <div className="mt-stack space-y-section">
          {TRACKS.map((track) => (
            <TrackGroup key={track.id} track={track} />
          ))}
        </div>
      </Section>

      <Section aria-labelledby="how">
        <Heading id="how">How it works</Heading>
        <ol className="mt-stack grid gap-x-12 gap-y-10 md:grid-cols-3 md:gap-x-8 lg:gap-x-12">
          {STEPS.map((step, i) => (
            <li key={step.title} className="border-t border-dlm-hairline2 pt-6">
              <p className="font-mono text-small text-dlm-muted" aria-hidden="true">
                {i + 1}
              </p>
              <Heading level={3} className="mt-3">
                {step.title}
              </Heading>
              <p className="mt-3 text-pretty">{step.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section aria-labelledby="price" side={<Heading id="price">What it costs</Heading>}>
        <p className="max-w-measure text-pretty text-lede text-dlm-fg">{SITE_FACTS.pricingNote}</p>
        <FactList className="mt-8">
          <FactRow label="Rooms">
            {SITE_FACTS.accommodation}, in the house. Larger groups use local rooms.
          </FactRow>
          <FactRow label="Longer work">
            Projects that need more than a few days run as{" "}
            <SmartLink to="/co-create" className={inlineLink}>
              co-creation
            </SmartLink>
            .
          </FactRow>
          <FactRow label="Free">
            <SmartLink to="/workshops" className={inlineLink}>
              {workshopList.length} self-guided workshops
            </SmartLink>{" "}
            on AI-powered knowledge work, for individuals and small teams.
          </FactRow>
        </FactList>
      </Section>

      <CtaBand title="Not sure which one fits?" to={RESIDENTIAL_ENQUIRY}>
        Skip the list and tell us the problem. We will suggest a programme, or a mix of them, on the call.
      </CtaBand>
    </SiteLayout>
  );
};

export default Programmes;
