import {
  ButtonLink,
  CtaBand,
  Heading,
  Lede,
  PageIntro,
  Photo,
  Quote,
  RuledList,
  Section,
  SiteLayout,
  SmartLink,
  TextLink,
} from "@/components/site";
import { FOUNDER } from "@/data/founder";
import { SITE_FACTS } from "@/data/site-facts";
import { testimonialDetail, testimonialsById } from "@/data/testimonials";
import { VENUE } from "@/data/venue";
import { useOGMeta } from "@/hooks/useOGMeta";
import { PAGE_OG_CONFIGS } from "@/lib/og-meta";

const SPRINT_ENQUIRY = "/contact?type=sme-sprint";

const INLINE_LINK =
  "text-dlm-fg underline decoration-dlm-hairline2 underline-offset-4 hover:decoration-dlm-bright";

interface Offer {
  id: string;
  title: string;
  price: string;
  unit: string;
  rows: { label: string; text: string }[];
  to: string;
  link: string;
}

/** The two offers. Same rows in the same order, so they can be read across. */
const OFFERS: Offer[] = [
  {
    id: "build-sprint",
    title: "Build sprint",
    price: `From ${SITE_FACTS.priceSprintFrom}`,
    unit: "one day",
    rows: [
      { label: "Suits", text: "One well-defined problem you want to see working before you spend more on it." },
      { label: "Length", text: "One day, after a call to agree what we will build." },
      { label: "People", text: `Up to ${SITE_FACTS.teamMax} of your team, with Dr John O'Hare and the specialists the problem needs.` },
      { label: "Where", text: "At the house, or at your own offices." },
      { label: "You leave with", text: "A working prototype, and notes on what it would take to go further." },
    ],
    to: SPRINT_ENQUIRY,
    link: "Ask about a sprint",
  },
  {
    id: "consulting",
    title: "Consulting and co-creation",
    price: "Priced to scope",
    unit: "agreed before work starts",
    rows: [
      { label: "Suits", text: "Work that needs more than a few days, or a technical decision you want a second view on." },
      { label: "Length", text: "Set by the scope and agreed before work starts." },
      { label: "People", text: "Your team and Dr John O'Hare throughout. Specialists join for the parts they know." },
      { label: "Where", text: `Agreed with you. Up to ${SITE_FACTS.teamMax} people can stay at the house for one to three days at a time.` },
      { label: "You leave with", text: "What the scope names: a tested prototype, a design, or a plan your team can carry out." },
    ],
    to: "/contact",
    link: "Describe the project",
  },
];

const STEPS = [
  {
    title: "Call",
    text: "You describe the problem, who it affects and what you have tried. There is no commitment at this point.",
    result: "A shared view of whether to scope it",
  },
  {
    title: "Scope",
    text: "We write down what will be built, who will work on it, how long it will take and how we will both know it works. The price comes from that scope.",
    result: "A written scope and price",
  },
  {
    title: "Build",
    text: "Your people work alongside ours on the real thing. The aim is something you can run early, so problems show while there is time to fix them.",
    result: "A prototype you can use",
  },
  {
    title: "Test",
    text: "We try it with your data, your users and your constraints. If it includes AI agents, we check what they can reach and who approves their actions.",
    result: "A list of what holds and what does not",
  },
  {
    title: "Hand over",
    text: "You receive the code and documentation, with a plan for putting it into use. The intellectual property stays with your organisation.",
    result: "Code, documentation and next steps",
  },
];

/** Names and descriptions follow each person's own bio in public/data/team. */
const SPECIALISTS = [
  { name: "Jon Cooke", field: "Full-stack development, cloud-native systems" },
  { name: "Kriss Dunk", field: "AI and computer vision" },
  { name: "John Donlon", field: "Network, cloud and cyber infrastructure" },
  { name: "Dr Toby Duckworth", field: "Embedded systems" },
  { name: "Dr Sean LCM Hill", field: "Robotics, XR and bespoke electronics" },
  { name: "Dr David Tully", field: "Unreal Engine and XR" },
];

const [QUOTE] = testimonialsById(["viv-andrews"]);

const CoCreate = () => {
  useOGMeta(PAGE_OG_CONFIGS.coCreate);

  return (
    <SiteLayout>
      <PageIntro
        eyebrow="Build sprints and consulting"
        title="Bring a hard problem. Build the answer with us."
        lede="Start with one day on one problem, or work with us for longer. Dr John O'Hare leads, and brings in the specialists your problem needs."
        aside={
          <Photo
            {...VENUE.lounge}
            priority
            sizes="(min-width: 1440px) 31rem, (min-width: 1024px) 38vw, 92vw"
            crop="aspect-[3/2] lg:aspect-[5/4]"
            caption={`The main room at ${SITE_FACTS.house}, Eskdale Green`}
          />
        }
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-7">
          <ButtonLink to="/contact">Request a call</ButtonLink>
          <TextLink to="#how-it-runs">How an engagement runs</TextLink>
        </div>
      </PageIntro>

      <Section aria-labelledby="offers">
        <Heading id="offers">Two ways to work with us</Heading>
        {/* Subgrid keeps the two offers' rows level from 768px. */}
        <div className="mt-stack grid gap-y-14 md:grid-cols-2 md:grid-rows-[repeat(7,auto)] md:gap-x-10 md:gap-y-0 lg:gap-x-16">
          {OFFERS.map((offer) => (
            <article
              key={offer.id}
              aria-labelledby={offer.id}
              className="border-t border-dlm-hairline2 pt-6 md:row-span-7 md:grid md:grid-rows-subgrid"
            >
              <div className="pb-8">
                <Heading level={3} id={offer.id}>
                  {offer.title}
                </Heading>
                <p className="mt-5 font-mono text-figure tabular-nums text-dlm-fg">{offer.price}</p>
                <p className="mt-1 text-small text-dlm-muted">{offer.unit}</p>
              </div>
              <dl className="md:row-span-5 md:grid md:grid-rows-subgrid">
                {offer.rows.map(({ label, text }) => (
                  <div
                    key={label}
                    className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-5 border-t border-dlm-hairline py-4 md:block lg:grid"
                  >
                    <dt className="text-small text-dlm-muted">{label}</dt>
                    <dd className="text-pretty text-dlm-fg md:mt-1 lg:mt-0">{text}</dd>
                  </div>
                ))}
              </dl>
              <div className="border-t border-dlm-hairline pt-4">
                <TextLink to={offer.to}>{offer.link}</TextLink>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-stack max-w-measure text-pretty">
          If you want your team trained as well, a{" "}
          <SmartLink to="/programmes" className={INLINE_LINK}>
            residential programme
          </SmartLink>{" "}
          runs for one to three days, from {SITE_FACTS.priceResidentialFrom} {SITE_FACTS.priceResidentialUnit}. If the
          worry is what your AI agents can do, start with{" "}
          <SmartLink to="/agent-security" className={INLINE_LINK}>
            agent security
          </SmartLink>
          .
        </p>
        <p className="mt-4 max-w-measure text-small text-dlm-muted">
          Prices are a guide. Every engagement is scoped and priced for your team.
        </p>
      </Section>

      <Section
        aria-labelledby="how-it-runs"
        side={
          <>
            <Heading id="how-it-runs">How an engagement runs</Heading>
            <p className="mt-4 max-w-measure text-pretty">
              A sprint fits the build and the first tests into one day. Longer work repeats them in stages.
            </p>
          </>
        }
      >
        <ol className="border-b border-dlm-hairline">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-4 border-t border-dlm-hairline py-7 md:grid-cols-[2.25rem_minmax(0,1fr)_13.5rem] md:gap-x-8"
            >
              <span className="pt-1 font-mono text-[0.8125rem] leading-6 text-dlm-muted" aria-hidden="true">
                {i + 1}
              </span>
              <div>
                <Heading level={3}>{step.title}</Heading>
                <p className="mt-2 max-w-measure text-pretty">{step.text}</p>
              </div>
              <p className="col-start-2 mt-4 text-small text-dlm-fg md:col-start-3 md:mt-0 md:pt-1">
                <span className="block text-dlm-muted">You get</span>
                {step.result}
              </p>
            </li>
          ))}
        </ol>
      </Section>

      <section aria-labelledby="who" className="border-y border-dlm-hairline bg-dlm-sunken">
        <div className="mx-auto grid w-full max-w-site gap-y-stack px-gutter py-section lg:grid-cols-12 lg:gap-x-12">
          <div className="lg:col-span-5">
            <Heading id="who">Who you work with</Heading>
            <Lede className="mt-5">
              {FOUNDER.name} founded dreamlab and leads every engagement.
            </Lede>
            <div className="mt-8 grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-x-6 gap-y-5 sm:grid-cols-[8rem_minmax(0,1fr)] lg:grid-cols-1 xl:grid-cols-[8rem_minmax(0,1fr)]">
              <Photo {...FOUNDER.portrait} crop="aspect-square" className="max-w-[8rem]" />
              <p className="max-w-measure text-pretty">
                He was Technical Director of the Octave mixed-reality lab at the University of Salford from 2007 to
                2022, and has managed over £8M in research grants. He created{" "}
                <SmartLink to={FOUNDER.visionflowUrl} className={INLINE_LINK}>
                  VisionFlow
                </SmartLink>
                , an agent stack. The source is public.
              </p>
            </div>
          </div>
          <div className="lg:col-span-7">
            <p className="max-w-measure text-pretty">
              Specialists join project by project, from a network of {SITE_FACTS.specialists}. The scope names who will
              work on yours. These are some of the people he can call on:
            </p>
            <RuledList className="mt-6">
              {SPECIALISTS.map((s) => (
                <li
                  key={s.name}
                  className="border-t border-dlm-hairline py-4 sm:grid sm:grid-cols-5 sm:gap-x-8"
                >
                  <p className="font-medium text-dlm-fg sm:col-span-2">{s.name}</p>
                  <p className="mt-0.5 sm:col-span-3 sm:mt-0">{s.field}</p>
                </li>
              ))}
            </RuledList>
            <TextLink to="/team" className="mt-4">
              Meet the team
            </TextLink>
          </div>
        </div>
      </section>

      <section aria-labelledby="house">
        <div className="mx-auto w-full max-w-site px-gutter py-section">
          <div className="grid gap-y-5 lg:grid-cols-12 lg:items-end lg:gap-x-12">
            <Heading id="house" className="lg:col-span-7">
              Room to think, away from the office
            </Heading>
            <div className="lg:col-span-5">
              <p className="max-w-measure text-pretty">
                When the work calls for a few days together, your team can stay at {SITE_FACTS.house} in Eskdale Green.
                It has {SITE_FACTS.accommodation}, and meals are included.
              </p>
              <TextLink to="/#tour" className="mt-3">
                Walk round the house in 3D
              </TextLink>
            </div>
          </div>
          <div className="mt-stack grid grid-cols-2 gap-4 lg:grid-cols-12 lg:gap-6">
            <Photo
              {...VENUE.kitchen}
              sizes="(min-width: 1024px) 30vw, 46vw"
              crop="aspect-[3/2]"
              caption="The kitchen"
              className="order-2 lg:order-none lg:col-span-4"
            />
            <Photo
              {...VENUE.back}
              sizes="(min-width: 1440px) 51rem, (min-width: 1024px) 62vw, 92vw"
              crop="aspect-[3/2] lg:aspect-[25/18]"
              caption="The back of the house and its terrace"
              className="order-1 col-span-2 lg:order-none lg:col-span-8 lg:row-span-2"
            />
            <Photo
              {...VENUE.fireside}
              sizes="(min-width: 1024px) 30vw, 46vw"
              crop="aspect-[3/2]"
              caption="The games room, with the stove lit"
              className="order-3 lg:order-none lg:col-span-4"
            />
          </div>
        </div>
      </section>

      {QUOTE && (
        <Section aria-label="Testimonial">
          <Quote name={QUOTE.name} detail={testimonialDetail(QUOTE)}>
            {QUOTE.quote}
          </Quote>
        </Section>
      )}

      <Section aria-labelledby="funding" side={<Heading id="funding">Funding you can explore</Heading>}>
        <div className="max-w-measure space-y-5 text-pretty">
          <p>
            If the work grows into a longer project, a Knowledge Transfer Partnership (KTP) is one route to look at. It
            is an agreement between your business and a university or research organisation, which recruits and
            supervises a graduate to work in your business for 12 to 36 months.
          </p>
          <p>
            The published grant rate is 67% of the full cost for small and medium-sized enterprises, and 50% for large
            companies. You would apply with the academic partner, and the funder decides.
          </p>
          <p>
            dreamlab is not the academic partner in a KTP. We can help you describe the technical problem before you
            approach one.
          </p>
        </div>
        <TextLink to="https://www.ktp-uk.org/business/" className="mt-5">
          KTP guidance for businesses
        </TextLink>
        <p className="mt-2 text-small text-dlm-muted">Rates as published there in December 2026.</p>
      </Section>

      <CtaBand title="Tell us about the problem">
        Send a few lines on what you want to build and what is in the way. We will arrange a call to scope it, and
        only then propose a plan and a price.
      </CtaBand>
    </SiteLayout>
  );
};

export default CoCreate;
