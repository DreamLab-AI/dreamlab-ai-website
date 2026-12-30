import {
  ButtonLink,
  CtaBand,
  Heading,
  PageIntro,
  Photo,
  RuledList,
  RuledRow,
  Section,
  SiteLayout,
  TextLink,
} from "@/components/site";
import { FOUNDER } from "@/data/founder";
import { SITE_FACTS } from "@/data/site-facts";
import { VENUE } from "@/data/venue";
import { useOGMeta } from "@/hooks/useOGMeta";
import { PAGE_OG_CONFIGS } from "@/lib/og-meta";

const VENTURE_ENQUIRY = "/contact?type=venture-lab";

const WAYS = [
  {
    title: "Build a first version",
    meta: ["1 day", `From ${SITE_FACTS.priceSprintFrom}`],
    text: "A build sprint on one well-defined problem: hands-on building, with expert guidance.",
    to: "/contact?type=sme-sprint",
  },
  {
    title: "Take your team to the house",
    meta: [
      SITE_FACTS.residentialDays,
      `From ${SITE_FACTS.priceResidentialFrom}`,
      ...SITE_FACTS.priceResidentialUnit.split(", "),
    ],
    text: `A residential for up to ${SITE_FACTS.teamMax} people, built around your product. You leave with a working prototype.`,
    to: "/contact?type=residential",
  },
  {
    title: "Work together for longer",
    meta: ["Priced to scope", "Agreed before work starts"],
    text: "Consulting and co-creation alongside your team, for a venture that needs more than a few days.",
    to: VENTURE_ENQUIRY,
  },
  {
    title: "Secure your agents",
    meta: ["Agent security"],
    text: "You leave with a threat model, a permissions and approval design, and prioritised findings.",
    to: "/contact?type=agent-security",
  },
];

const Ventures = () => {
  useOGMeta(PAGE_OG_CONFIGS.ventures);

  return (
    <SiteLayout>
      <PageIntro
        eyebrow="Ventures"
        title="Building a company on a hard technical problem?"
        lede="dreamlab works with founders and small teams on AI agents, immersive and creative technology, and cyber trust. Dr John O'Hare leads, and specialists join where the project needs them."
        aside={
          <Photo
            {...VENUE.back}
            priority
            sizes="(min-width: 1440px) 32rem, (min-width: 1024px) 38vw, 92vw"
            crop="aspect-[3/2]"
            caption={`${SITE_FACTS.house}, Eskdale Green. Teams stay, eat and work here.`}
          />
        }
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-7">
          <ButtonLink to={VENTURE_ENQUIRY}>Request a call</ButtonLink>
          <TextLink to="/co-create">How co-creation works</TextLink>
        </div>
      </PageIntro>

      <Section
        aria-labelledby="ways"
        side={
          <>
            <Heading id="ways">Ways to work together</Heading>
            <p className="mt-4 max-w-measure text-pretty">
              Start as small as one day. Every engagement is scoped and priced for your team.
            </p>
            <TextLink to="/agent-security" className="mt-4">
              How agent security works
            </TextLink>
          </>
        }
      >
        <RuledList>
          {WAYS.map((way) => (
            <RuledRow
              key={way.title}
              title={way.title}
              to={way.to}
              meta={way.meta.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            >
              {way.text}
            </RuledRow>
          ))}
        </RuledList>
      </Section>

      <Section aria-labelledby="who" side={<Heading id="who">Who you work with</Heading>}>
        <div className="grid gap-8 sm:grid-cols-[10rem_minmax(0,1fr)] md:grid-cols-[14rem_minmax(0,1fr)]">
          <Photo {...FOUNDER.portrait} crop="aspect-square" className="max-w-[14rem]" />
          <div className="max-w-measure space-y-4 text-pretty">
            <p className="text-lede text-dlm-fg">{FOUNDER.name}, Founder of dreamlab AI.</p>
            <p>
              PhD in telepresence from the University of Salford, 2019. Technical Director of its Octave
              mixed-reality lab from 2007 to 2022, with over £8M in research grants managed. Creator of
              VisionFlow, an agent stack. The source is public.
            </p>
            <p>
              The company is his own. Specialists from a network of {SITE_FACTS.specialists} join project by
              project.
            </p>
            <div className="flex flex-wrap gap-x-8">
              <TextLink to="/team">Meet the team</TextLink>
              <TextLink to="/research">See the research</TextLink>
            </div>
          </div>
        </div>
      </Section>

      <CtaBand title="Tell us what you are building" to={VENTURE_ENQUIRY}>
        Send a few lines about the product and the part that is hard. We will arrange a call, and only then
        propose a way of working and a price.
      </CtaBand>
    </SiteLayout>
  );
};

export default Ventures;
