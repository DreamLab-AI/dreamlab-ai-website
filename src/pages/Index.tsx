import {
  ButtonLink,
  Container,
  CtaBand,
  Eyebrow,
  Fact,
  FactGrid,
  FactList,
  FactRow,
  Faq,
  Heading,
  Lede,
  Photo,
  Quote,
  RuledList,
  RuledRow,
  Section,
  SiteLayout,
  SmartLink,
  TextLink,
  type FaqItem,
} from "@/components/site";
import HouseTour from "@/components/site/house-model/HouseTour";
import { FOUNDER } from "@/data/founder";
import { FEATURED_PROGRAMMES } from "@/data/programmes";
import { SITE_FACTS } from "@/data/site-facts";
import { testimonialDetail, testimonialsById } from "@/data/testimonials";
import { EQUIPMENT, VENUE } from "@/data/venue";
import { useOGMeta } from "@/hooks/useOGMeta";
import { PAGE_OG_CONFIGS } from "@/lib/og-meta";

const RESIDENTIAL_ENQUIRY = "/contact?type=residential";

/** What goes wrong with an agent that can act, in terms a buyer can check. */
const AGENT_RISKS = [
  {
    title: "It follows the wrong instructions",
    text: "A line hidden in an email or a web page is read as an order, and the agent carries it out.",
  },
  {
    title: "It can reach too much",
    text: "It holds more access than its task needs, so one mistake spreads further than it should.",
  },
  {
    title: "Nobody is asked",
    text: "A high-risk action goes through without a person approving it first.",
  },
];

const WAYS_IN = [
  {
    title: "Residential training",
    price: `From ${SITE_FACTS.priceResidentialFrom}`,
    unit: SITE_FACTS.priceResidentialUnit,
    text: "One to three days at the house for up to four people, built around a problem you bring.",
    to: "/programmes",
    link: "See the programmes",
  },
  {
    title: "Build sprint",
    price: `From ${SITE_FACTS.priceSprintFrom}`,
    unit: "one day",
    text: "One day on one well-defined problem: hands-on building, with expert guidance.",
    to: "/contact?type=sme-sprint",
    link: "Ask about a sprint",
  },
  {
    title: "Consulting and co-creation",
    price: "Priced to scope",
    unit: "agreed before work starts",
    text: "Longer work alongside your team, for projects that need more than a few days.",
    to: "/co-create",
    link: "How co-creation works",
  },
];

/** People outside the company who say something specific. */
const QUOTES = testimonialsById(["google-local-guide-2026-10", "viv-andrews"]);

const FAQS: FaqItem[] = [
  {
    q: "Does dreamlab run AI and agentic training in the Lake District?",
    a: "Yes. dreamlab runs residential AI and agents training from its house in the Lake District, Cumbria. Teams work on agentic workflows, AI integration and rapid prototyping, scoped to their own projects, and can continue with the free self-guided curriculum afterwards.",
  },
  {
    q: "What is dreamlab?",
    a: `dreamlab is an Applied Innovation Lab in the UK Lake District, founded and led by Dr John O'Hare. It trains and builds with teams on AI, immersive XR, cyber trust and creative technology, and draws on a network of ${SITE_FACTS.specialists} specialists who join project by project.`,
  },
  {
    q: "Where is dreamlab located?",
    a: `dreamlab is at ${SITE_FACTS.house}, Eskdale Green, in the Lake District, Cumbria, United Kingdom. Programmes are residential: the house has ${SITE_FACTS.accommodation}, and larger groups use local rooms.`,
  },
  {
    q: "What do the residential programmes involve?",
    a: `One to three days of practical work on your team's own project, full-board. Dr John O'Hare leads, and specialists from the network join where the problem calls for them. ${SITE_FACTS.pricingNote}`,
  },
  {
    q: "Are the self-guided courses free?",
    a: "Yes. dreamlab publishes a free 10-phase, 57+ hour self-guided curriculum covering AI foundations, AI APIs, Claude Code, local AI and RAG, Docker, AI agents and orchestration, QA and publishing, and SEO and AI discoverability. No registration is required.",
  },
  {
    q: "Who are dreamlab programmes for?",
    a: "Teams that need applied capability, not just theory: engineering groups adopting AI, studios moving into virtual production, and organisations that want to run AI agents safely. Programmes are scoped per team rather than sold as fixed courses.",
  },
  {
    q: "How do I request a call with dreamlab?",
    a: `Use the contact form at dreamlab-ai.com/contact or email ${SITE_FACTS.email}. Messages sent through the form are end-to-end encrypted. The call is for scoping your team's goals before any programme is proposed.`,
  },
];

const Hero = () => (
  <Container className="pb-stack pt-[clamp(2.5rem,1.5rem+3vw,4rem)]">
    <Eyebrow className="mb-5">Residential AI training, Cumbria</Eyebrow>
    <Heading level={1}>
      <span className="lg:block">Bring your team to the Lake District.</span>{" "}
      <span className="lg:block">Leave with a working prototype.</span>
    </Heading>
    <div className="mt-6 grid gap-y-10 lg:mt-12 lg:grid-cols-12 lg:gap-x-12">
      {/* Bottom-aligned with the photo, less its caption. */}
      <div className="lg:col-span-4 lg:self-end lg:pb-9">
        <Lede>
          One to three days for up to four people, from {SITE_FACTS.priceResidentialFrom}{" "}
          {SITE_FACTS.priceResidentialUnit}. Led by Dr John O'Hare, with specialists joining for your problem.
        </Lede>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-7 lg:flex-col lg:items-start lg:gap-3">
          <ButtonLink to={RESIDENTIAL_ENQUIRY}>Request a call</ButtonLink>
          <TextLink to="/programmes">See the programmes</TextLink>
        </div>
      </div>
      <Photo
        {...VENUE.aerialHouseWide}
        priority
        sizes="(min-width: 1440px) 51rem, (min-width: 1024px) 62vw, 92vw"
        crop="aspect-[4/3] object-[60%_50%] sm:aspect-[16/9]"
        caption={`${SITE_FACTS.house}, Eskdale Green. Teams stay, eat and work here.`}
        className="lg:col-span-8"
      />
    </div>
  </Container>
);

const Index = () => {
  useOGMeta(PAGE_OG_CONFIGS.home);

  return (
    <SiteLayout>
      <Hero />

      <section aria-label="Key facts">
        <Container>
          {/* The next section's hairline closes the grid. */}
          <FactGrid className="border-b-0">
            <Fact label="Length" value={SITE_FACTS.residentialDays} note="residential" />
            <Fact label="Team" value={`Up to ${SITE_FACTS.teamMax}`} note="people, one problem" />
            <Fact label="Price from" value={SITE_FACTS.priceResidentialFrom} note={SITE_FACTS.priceResidentialUnit} />
            <Fact label="Rooms" value={`${SITE_FACTS.bedrooms} bedrooms`} note={`${SITE_FACTS.beds} beds, in the house`} />
          </FactGrid>
        </Container>
      </section>

      <Section
        aria-labelledby="programmes"
        side={
          <>
            <Heading id="programmes">Start from a programme</Heading>
            <p className="mt-4 max-w-measure text-pretty">
              Each one is a starting point. We shape it around your team and the problem you bring.
            </p>
            <TextLink to="/programmes" className="mt-4">
              All {SITE_FACTS.programmes} programmes
            </TextLink>
          </>
        }
      >
        <RuledList>
          {FEATURED_PROGRAMMES.map((p) => (
            <RuledRow
              key={p.slug}
              title={p.title}
              to={`/programmes#${p.slug}`}
              meta={
                <>
                  {p.duration}
                  <br />
                  {p.format}
                </>
              }
            >
              {p.summary}
            </RuledRow>
          ))}
        </RuledList>
      </Section>

      <section aria-labelledby="agent-security" className="border-y border-dlm-hairline bg-dlm-sunken">
        <Container className="py-section">
          <div className="grid gap-y-6 lg:grid-cols-12 lg:items-end lg:gap-x-12">
            <Heading id="agent-security" className="lg:col-span-7">
              An AI agent can read, decide and act for you. So can whoever fools it.
            </Heading>
            <p className="max-w-measure text-pretty lg:col-span-5">
              Bring a workflow you run, or plan to run. We map what the agent can reach, then try to break it with you
              in the room.
            </p>
          </div>
          <div className="mt-stack grid gap-x-12 gap-y-stack lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h3 className="mb-4 text-small font-medium text-dlm-muted">What goes wrong</h3>
              <RuledList>
                {AGENT_RISKS.map((risk) => (
                  <li key={risk.title} className="border-t border-dlm-hairline py-5 sm:grid sm:grid-cols-5 sm:gap-x-8">
                    <p className="font-medium text-dlm-fg sm:col-span-2">{risk.title}</p>
                    <p className="mt-1 text-pretty sm:col-span-3 sm:mt-0">{risk.text}</p>
                  </li>
                ))}
              </RuledList>
            </div>
            <div className="lg:col-span-5">
              <h3 className="mb-4 text-small font-medium text-dlm-muted">What you leave with</h3>
              <RuledList>
                {["A threat model of your agents", "A permissions and approval design", "Prioritised findings to fix"].map(
                  (item) => (
                    <li key={item} className="border-t border-dlm-hairline py-5 text-heading text-dlm-fg">
                      {item}
                    </li>
                  ),
                )}
              </RuledList>
            </div>
          </div>
          <div className="mt-stack grid gap-x-12 gap-y-4 lg:grid-cols-12 lg:items-center">
            <p className="max-w-measure text-pretty lg:col-span-7">
              Dr John O'Hare created{" "}
              <SmartLink
                to={FOUNDER.visionflowUrl}
                className="text-dlm-fg underline decoration-dlm-hairline2 underline-offset-4 hover:decoration-dlm-bright"
              >
                VisionFlow
              </SmartLink>
              , an agent stack, and security-tests it himself. The source is public. In it, agents hold their own keys and people
              are meant to review and sign changes to shared knowledge. Some development paths do not yet enforce that.
            </p>
            <TextLink to="/agent-security" className="justify-self-start lg:col-span-5">How agent security works</TextLink>
          </div>
        </Container>
      </section>

      <section aria-labelledby="founder">
        <Container className="grid gap-y-10 py-section lg:grid-cols-12 lg:gap-x-12">
          <Photo
            {...FOUNDER.portrait}
            crop="aspect-square"
            className="max-w-[16rem] sm:max-w-[20rem] lg:col-span-4 lg:max-w-none"
          />
          <div className="lg:col-span-8">
            <Heading id="founder">Led by {FOUNDER.name}</Heading>
            <Lede className="mt-5">
              Founder of dreamlab. More than 25 years in the field, with over £8M in research grants managed.
              Creator of the VisionFlow agent stack.
            </Lede>
            <RuledList className="mt-stack">
              {[...FOUNDER.roles.slice(0, 3), ...FOUNDER.background].map((c) => (
                <li
                  key={c.title}
                  className="grid gap-x-8 gap-y-1 border-t border-dlm-hairline py-4 sm:grid-cols-[6.5rem_minmax(0,1fr)]"
                >
                  <span className="font-mono text-[0.8125rem] leading-6 text-dlm-muted">{c.when}</span>
                  <span>
                    <span className="text-dlm-fg">{c.title}</span>
                    {c.detail && <span className="block text-small">{c.detail}</span>}
                  </span>
                </li>
              ))}
            </RuledList>
            <p className="mt-4 text-small text-dlm-muted">
              Current as of {FOUNDER.asOf}. These roles are his own.
            </p>
            <p className="mt-8 max-w-measure text-pretty">
              Specialists join per project: Kriss Dunk on computer vision, John Donlon on network and cloud
              infrastructure, Bernard Steer on spatial audio, and others as the problem needs them.
            </p>
            <TextLink to="/team" className="mt-3">
              Meet the team
            </TextLink>
          </div>
        </Container>
      </section>

      <Section aria-labelledby="place">
        <div className="grid gap-y-5 lg:grid-cols-12 lg:items-end lg:gap-x-12">
          <Heading id="place" className="lg:col-span-7">
            You stay where you work
          </Heading>
          <p className="max-w-measure text-pretty lg:col-span-5">
            {SITE_FACTS.house} is in Eskdale Green, in the western Lake District. One table for work and meals, and
            the fells outside the window.
          </p>
        </div>
        <div className="mt-stack grid grid-cols-2 gap-4 lg:grid-cols-12 lg:gap-6">
          <Photo
            {...VENUE.openPlan}
            sizes="(min-width: 1440px) 51rem, (min-width: 1024px) 62vw, 92vw"
            crop="aspect-[3/2]"
            caption="The main room, with the long window on the fells"
            className="col-span-2 lg:col-span-8 lg:row-span-2"
          />
          <Photo
            {...VENUE.dining}
            sizes="(min-width: 1024px) 30vw, 46vw"
            crop="aspect-[3/2]"
            caption="The long table"
            className="lg:col-span-4"
          />
          <Photo
            {...VENUE.loftBedroom}
            sizes="(min-width: 1024px) 30vw, 46vw"
            crop="aspect-[3/2]"
            caption="One of the bedrooms"
            className="lg:col-span-4"
          />
        </div>
        <div className="mt-stack grid gap-y-stack lg:grid-cols-12 lg:gap-x-12">
          <FactList className="lg:order-last lg:col-span-6 lg:self-start">
            <FactRow label="Rooms">{SITE_FACTS.accommodation}. Local rooms for larger groups.</FactRow>
            <FactRow label="Meals">Full-board, included in the residential price.</FactRow>
            <FactRow label="Lab">{EQUIPMENT.join(", ")}.</FactRow>
          </FactList>
          <Photo
            {...VENUE.aerial}
            sizes="(min-width: 1024px) 38rem, 92vw"
            caption="Eskdale Green from the air"
            className="max-w-[45rem] lg:col-span-6"
          />
        </div>
        <div className="mt-section">
          <Heading id="tour">Walk round the house and the lab</Heading>
          <HouseTour className="mt-stack" />
        </div>
      </Section>

      <Section aria-labelledby="ways-in">
        <Heading id="ways-in">Three ways in</Heading>
        <div className="mt-stack grid gap-x-12 gap-y-10 md:grid-cols-3 md:gap-x-8 lg:gap-x-12">
          {WAYS_IN.map((way) => (
            <div key={way.title} className="flex flex-col border-t border-dlm-hairline2 pt-6">
              <Heading level={3}>{way.title}</Heading>
              <p className="mt-4 font-mono text-dlm-fg">{way.price}</p>
              <p className="text-small text-dlm-muted">{way.unit}</p>
              <p className="mb-3 mt-4 text-pretty">{way.text}</p>
              <TextLink to={way.to} className="mt-auto self-start">
                {way.link}
              </TextLink>
            </div>
          ))}
        </div>
        <p className="mt-stack max-w-measure text-pretty text-small text-dlm-muted">{SITE_FACTS.pricingNote}</p>
      </Section>

      <Section aria-labelledby="quotes" side={<Heading id="quotes">What people say</Heading>}>
        <div className="space-y-14">
          {QUOTES.map((t) => (
            <Quote key={t.id} name={t.name} detail={testimonialDetail(t)}>
              {t.quote}
            </Quote>
          ))}
        </div>
        <TextLink to="/testimonials" className="mt-8">
          All testimonials
        </TextLink>
      </Section>

      <Section aria-labelledby="faq" side={<Heading id="faq">Questions</Heading>}>
        <Faq items={FAQS} structuredData />
      </Section>

      <CtaBand title="Tell us what your team is trying to build" to={RESIDENTIAL_ENQUIRY}>
        Send a few lines about the problem. We will arrange a call to scope it, and only then propose a programme and
        a price.
      </CtaBand>
    </SiteLayout>
  );
};

export default Index;
