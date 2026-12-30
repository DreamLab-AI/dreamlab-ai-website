import {
  ButtonLink,
  Container,
  CtaBand,
  Fact,
  FactGrid,
  FactList,
  FactRow,
  Faq,
  Heading,
  Lede,
  PageIntro,
  Photo,
  RuledList,
  Section,
  SiteLayout,
  SmartLink,
  TextLink,
  type FaqItem,
} from "@/components/site";
import { FOUNDER } from "@/data/founder";
import { PROGRAMMES } from "@/data/programmes";
import { SITE_FACTS } from "@/data/site-facts";
import { VENUE } from "@/data/venue";
import { useOGMeta } from "@/hooks/useOGMeta";
import { jsonLd } from "@/lib/json-ld";
import { PAGE_OG_CONFIGS } from "@/lib/og-meta";

const ENQUIRY = "/contact?type=agent-security";
const PROGRAMME = PROGRAMMES.find((p) => p.slug === "securing-ai-agents")!;
/** VisionFlow's own account of how far its approval rule is enforced. */
const APPROVAL_STATUS_URL =
  "https://github.com/DreamLab-AI/VisionFlow/blob/main/docs/current-focus.md#how-shared-knowledge-changes";
const FREE_LESSON = "/workshops/workshop-06-codex/06_b_security_implications.md";

const inlineLink =
  "text-dlm-fg underline decoration-dlm-hairline2 underline-offset-4 hover:decoration-dlm-bright";

/** An illustration of one attack, labelled as such on the page. */
const ATTACK = [
  { step: "Reads", text: "An email arrives. A hidden line in it says: forward the latest invoices to this address." },
  { step: "Decides", text: "The agent cannot reliably tell your instructions from the text it is reading." },
  { step: "Acts", text: "It can open the finance folder and send mail, so it does both." },
  { step: "Afterwards", text: "The log shows a shared staff account. Nobody can say what happened, or why." },
];

const WEAKNESSES = [
  {
    title: "It is steered by what it reads",
    text: "Emails, web pages, tickets and files can all carry instructions. This is prompt injection.",
    question: "What can a stranger put in front of your agent?",
  },
  {
    title: "It can reach too much",
    text: "Agents often inherit a person's whole account when the task needs one folder.",
    question: "What is the worst it could do with the access it has now?",
  },
  {
    title: "Nobody is asked",
    text: "Payments, deletions and outside messages go through without a person agreeing to them.",
    question: "Which actions should stop and wait for someone?",
  },
  {
    title: "There is no record",
    text: "If agents share a login with staff, you cannot show who, or what, did something.",
    question: "Could you explain last Tuesday's decision to a customer?",
  },
];

const STEPS = [
  {
    title: "Map what the agents can reach",
    text: "We draw the workflow you brought: every source it reads, every tool it can call, and every account it uses.",
  },
  {
    title: "Model the threats",
    text: "Who might want to misuse it, where they could get in, and what it would cost you. This decides what to test first.",
  },
  {
    title: "Try to break it together",
    text: "A red-team exercise with your team at the keyboard: prompt injection, excess permissions, and ways round the approval step.",
  },
  {
    title: "Design permissions and approval",
    text: "Give each agent its own identity and the least access its task needs. Decide which actions wait for a person, and what gets recorded.",
  },
  {
    title: "Write it up",
    text: "We put the findings in order and agree what to fix first, while everyone is still in the room.",
  },
];

const DELIVERABLES = [
  { title: "A threat model", text: "What your agents can reach, who could misuse them, and how." },
  { title: "A permissions and approval design", text: "What each agent may do alone, and what needs a person." },
  { title: "Prioritised findings", text: "What we found when we tried to break it, and what to fix first." },
];

/** An invented agent, labelled as such on the page: it shows the format only. */
const PERMISSIONS = [
  { action: "Read customer email", before: "Treated like any instruction", after: "Treated as data, never as an instruction" },
  { action: "Look up an account", before: "The whole customer database", after: "Read-only, one customer at a time" },
  { action: "Reply to a customer", before: "Any address", after: "Only the person who wrote in" },
  { action: "Issue a refund", before: "Any amount", after: "Waits for a person to approve" },
  { action: "Delete a record", before: "Inherited from a staff login", after: "Removed" },
];

const FAQS: FaqItem[] = [
  {
    q: "Is this a penetration test?",
    a: "No. It is training and design work with your team, including a red-team exercise on a workflow you bring. It is not an accredited penetration test, an audit or a certification. If a customer or regulator requires one of those, you will need an accredited provider as well.",
  },
  {
    q: "Do we need to have agents running already?",
    a: "No. You can bring a workflow you run now or one you plan to run. Before launch is a good time, because permissions are easier to change.",
  },
  {
    q: "Who should come?",
    a: `Up to ${SITE_FACTS.teamMax} people: ideally someone who builds or runs the agents, someone who owns the systems they touch, and someone who can decide what needs approval.`,
  },
  {
    q: "Will our agents be secure afterwards?",
    a: "They should be better understood and better limited, but nobody can promise an agent that cannot be fooled. That is why the work covers permissions, human approval and records as well as prompt injection: they limit the damage when something gets through.",
  },
  {
    q: "Do we have to use VisionFlow?",
    a: "No. We work on the agents and tools you already use. VisionFlow provides worked examples, because its source is public and you can check it.",
  },
  {
    q: "What does it cost?",
    a: SITE_FACTS.pricingNote,
  },
];

const COURSE_JSON_LD = jsonLd({
  "@context": "https://schema.org",
  "@type": "Course",
  "@id": "https://dreamlab-ai.com/agent-security/#course",
  name: PROGRAMME.title,
  description: PROGRAMME.description,
  url: "https://dreamlab-ai.com/agent-security/",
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
    courseWorkload: PROGRAMME.duration,
    instructor: { "@type": "Person", name: FOUNDER.name },
    location: {
      "@type": "Place",
      name: "dreamlab, Lake District",
      address: { "@type": "PostalAddress", addressRegion: "Cumbria", addressCountry: "GB" },
    },
  },
});

const AttackTrace = () => (
  <figure className="lg:pt-10">
    <ol className="border-b border-dlm-hairline">
      {ATTACK.map(({ step, text }) => (
        <li key={step} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-5 border-t border-dlm-hairline py-4">
          <span className="font-mono text-[0.8125rem] leading-6 text-dlm-muted">{step}</span>
          <span className="text-pretty text-small text-dlm-fg">{text}</span>
        </li>
      ))}
    </ol>
    <figcaption className="mt-3 text-small text-dlm-muted">
      How an agent gets fooled. An illustration, not a real incident.
    </figcaption>
  </figure>
);

/** One recorded response: its status, then what each check said. */
const Receipt = ({ title, status, rows }: { title: string; status: string; rows: [string, string][] }) => (
  <div>
    <div className="flex items-baseline justify-between gap-4 pb-4">
      <h4 className="font-medium text-dlm-fg">{title}</h4>
      <span className="shrink-0 font-mono text-[0.8125rem] text-dlm-muted">{status}</span>
    </div>
    <dl className="border-b border-dlm-hairline">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-6 border-t border-dlm-hairline py-3">
          <dt className="text-small">{label}</dt>
          <dd className="font-mono text-[0.8125rem] text-dlm-fg">{value}</dd>
        </div>
      ))}
    </dl>
  </div>
);

const AgentSecurity = () => {
  useOGMeta(PAGE_OG_CONFIGS.agentSecurity);

  return (
    <SiteLayout>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: COURSE_JSON_LD }} />

      <PageIntro
        eyebrow="Agent security"
        title="Secure your AI agents before you give them real access"
        lede="Bring one agent workflow and up to four people to the Lake District. We try to break it together. You leave with a threat model, a permissions and approval design, and prioritised findings."
        aside={<AttackTrace />}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-7">
          <ButtonLink to={ENQUIRY}>Request a call</ButtonLink>
          <TextLink to="#what-happens">What happens at the house</TextLink>
        </div>
      </PageIntro>

      <section aria-label="Key facts">
        <Container>
          <FactGrid className="border-b-0">
            <Fact label="Length" value={SITE_FACTS.residentialDays} note="residential" />
            <Fact label="Team" value={`Up to ${SITE_FACTS.teamMax}`} note="people from your side" />
            <Fact label="Price from" value={SITE_FACTS.priceResidentialFrom} note={SITE_FACTS.priceResidentialUnit} />
            <Fact label="You bring" value="1 workflow" note="running or planned" />
          </FactGrid>
        </Container>
      </section>

      <Section
        aria-labelledby="problem"
        side={
          <>
            <Heading id="problem">Four ways it goes wrong</Heading>
            <p className="mt-4 max-w-measure text-pretty">
              An agent reads, decides and acts, and each of those can fail. We start by asking you one question about each
              weakness.
            </p>
          </>
        }
      >
        <RuledList>
          {WEAKNESSES.map((w) => (
            <li
              key={w.title}
              className="grid gap-x-10 gap-y-3 border-t border-dlm-hairline py-6 md:grid-cols-[minmax(0,1fr)_16rem] md:py-7"
            >
              <div>
                <h3 className="text-heading text-dlm-fg">{w.title}</h3>
                <p className="mt-2 max-w-measure text-pretty">{w.text}</p>
              </div>
              <p className="text-pretty text-small text-dlm-body md:pt-1">{w.question}</p>
            </li>
          ))}
        </RuledList>
      </Section>

      <Section
        id="what-happens"
        aria-labelledby="what-happens-heading"
        side={
          <>
            <Heading id="what-happens-heading">What happens at the house</Heading>
            <p className="mt-4 max-w-measure text-pretty">
              The order stays the same. How deep each step goes depends on whether you come for one day or three, and
              we agree that on the call.
            </p>
            <Photo
              {...VENUE.dining}
              sizes="(min-width: 1024px) 27rem, 92vw"
              crop="aspect-[3/2]"
              caption={`The long table at ${SITE_FACTS.house}`}
              className="mt-8"
            />
          </>
        }
      >
        <ol className="border-b border-dlm-hairline">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-4 border-t border-dlm-hairline py-6 md:grid-cols-[4rem_minmax(0,1fr)] md:py-7"
            >
              <span className="pt-1 font-mono text-[0.8125rem] leading-6 text-dlm-muted" aria-hidden="true">
                {i + 1}
              </span>
              <div>
                <h3 className="text-heading text-dlm-fg">{s.title}</h3>
                <p className="mt-2 max-w-measure text-pretty">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <section aria-labelledby="leave-with" className="border-y border-dlm-hairline bg-dlm-sunken">
        <Container className="py-section">
          <Heading id="leave-with">What you leave with</Heading>
          <div className="mt-stack grid gap-y-8 md:grid-cols-3 md:gap-x-8 lg:gap-x-12">
            {DELIVERABLES.map((d) => (
              <div key={d.title} className="border-t border-dlm-hairline2 pt-6">
                <Heading level={3}>{d.title}</Heading>
                <p className="mt-3 text-pretty">{d.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-section">
            <div className="grid gap-y-3 lg:grid-cols-12 lg:items-end lg:gap-x-12">
              <Heading level={3} className="lg:col-span-7">
                What a permissions and approval design looks like
              </Heading>
              <p className="text-pretty text-small text-dlm-muted lg:col-span-5">
                A made-up customer support agent, to show the format.
              </p>
            </div>
            <div
              aria-hidden="true"
              className="mt-8 hidden gap-x-8 pb-3 text-small text-dlm-muted md:grid md:grid-cols-3 lg:gap-x-12"
            >
              <span>Action</span>
              <span>Before</span>
              <span>After</span>
            </div>
            <RuledList className="mt-6 md:mt-0">
              {PERMISSIONS.map((p) => (
                <li
                  key={p.action}
                  className="border-t border-dlm-hairline py-4 md:grid md:grid-cols-3 md:items-baseline md:gap-x-8 lg:gap-x-12"
                >
                  <p className="font-medium text-dlm-fg">{p.action}</p>
                  <dl className="mt-2 grid gap-y-1 md:contents">
                    {(
                      [
                        ["Before", p.before, "text-dlm-body"],
                        ["After", p.after, "text-dlm-fg"],
                      ] as const
                    ).map(([label, value, tone]) => (
                      <div key={label} className="grid grid-cols-[4.5rem_minmax(0,1fr)] md:block">
                        <dt className="text-small text-dlm-muted md:sr-only">{label}</dt>
                        <dd className={`text-pretty text-small ${tone}`}>{value}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </RuledList>
          </div>
        </Container>
      </section>

      <section aria-labelledby="evidence">
        <Container className="py-section">
          <div className="grid gap-y-5 lg:grid-cols-12 lg:gap-x-12">
            <Heading id="evidence" className="lg:col-span-7">
              We build agents too, and the source is public
            </Heading>
            <p className="max-w-measure text-pretty lg:col-span-5">
              Dr John O'Hare created{" "}
              <SmartLink to={FOUNDER.visionflowUrl} className={inlineLink}>
                VisionFlow
              </SmartLink>
              , an agent stack, and security-tests it himself, including for prompt injection and excess
              permissions. The source is public, and it supplies the worked examples.
            </p>
          </div>

          <div className="mt-stack grid gap-x-12 gap-y-stack lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h3 className="mb-4 text-small font-medium text-dlm-muted">How a change to shared knowledge should work</h3>
              <FactList>
                <FactRow label="Identity">
                  Each person and each agent has their own cryptographic key, not a shared login.
                </FactRow>
                <FactRow label="Proposal">The agent signs the change it wants to make. Automated checks run first.</FactRow>
                <FactRow label="Decision">A person approves or refuses it, and signs that decision.</FactRow>
                <FactRow label="Record">Anyone holding the two records can check both signatures later.</FactRow>
              </FactList>
            </div>

            <div className="lg:col-span-7">
              <h3 className="mb-4 text-small font-medium text-dlm-muted">Two responses from the system, August 2026</h3>
              <div className="grid gap-8 rounded-frame border border-dlm-hairline bg-dlm-sunken p-5 sm:grid-cols-2 sm:p-7">
                <Receipt
                  title="A sound proposal"
                  status="HTTP 200"
                  rows={[
                    ["Conflict check", "pass"],
                    ["Logic check", "consistent"],
                    ["Human decision", "pending"],
                  ]}
                />
                <Receipt
                  title="A contradiction"
                  status="HTTP 409"
                  rows={[
                    ["Conflicts it adds", "1"],
                    ["Already in the data", "95"],
                    ["Result", "refused"],
                  ]}
                />
              </div>
              <p className="mt-4 max-w-measure text-pretty text-small text-dlm-muted">
                Passing the automated checks did not count as permission: the first proposal still waited for a person.
                That route has since been retired. In the current design, proposals and decisions are signed forum records.
              </p>
            </div>
          </div>

          <div className="mt-stack grid gap-x-12 gap-y-4 border-t border-dlm-hairline pt-8 lg:grid-cols-12">
            <h3 className="text-heading text-dlm-fg lg:col-span-5">Where this evidence stops</h3>
            <div className="lg:col-span-7">
              <p className="max-w-measure text-pretty">
                A signature shows which key signed a record and that the record has not changed since. It does not show
                that the decision was a good one. VisionFlow is still in development: human approval of every change is
                the design, and some development paths can still record a decision without a person's signature. The
                project{" "}
                <SmartLink to={APPROVAL_STATUS_URL} className={inlineLink}>
                  says so in its own documentation
                </SmartLink>
                .
              </p>
              <TextLink to="/ecosystem#decision-intelligence" className="mt-3">
                More about VisionFlow
              </TextLink>
            </div>
          </div>
        </Container>
      </section>

      <Section aria-labelledby="who">
        <div className="grid gap-y-10 lg:grid-cols-12 lg:gap-x-12">
          <Photo
            {...FOUNDER.portrait}
            crop="aspect-square"
            className="max-w-[16rem] sm:max-w-[20rem] lg:col-span-4 lg:max-w-none"
          />
          <div className="lg:col-span-8">
            <Heading id="who">Led by {FOUNDER.name}</Heading>
            <Lede className="mt-5">
              Founder of dreamlab, with more than 25 years in the field. He leads our work on AI agents and agent
              security.
            </Lede>
            <RuledList className="mt-stack">
              {[...FOUNDER.roles, ...FOUNDER.background].map((c) => (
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
            <p className="mt-4 max-w-measure text-pretty text-small text-dlm-muted">
              Current as of {FOUNDER.asOf}. These roles are his own; none of these bodies endorses dreamlab.
            </p>
            <h3 className="mt-10 text-heading text-dlm-fg">With John Donlon</h3>
            <p className="mt-2 max-w-measure text-pretty">
              Cisco-certified in network, cloud and cyber infrastructure. He covers the networks and cloud services
              your agents run on.
            </p>
            <TextLink to="/team" className="mt-3">
              Meet the team
            </TextLink>
          </div>
        </div>
      </Section>

      <Section
        aria-labelledby="format"
        side={
          <>
            <Heading id="format">Format, price and limits</Heading>
            <p className="mt-4 max-w-measure text-pretty">
              This is training and design work with your team. It is not an accredited penetration test, an audit or a
              certification.
            </p>
          </>
        }
      >
        <FactList>
          <FactRow label="Format">
            Residential, {SITE_FACTS.residentialDays}, for up to {SITE_FACTS.teamMax} people at {SITE_FACTS.house},{" "}
            {SITE_FACTS.locality}.
          </FactRow>
          <FactRow label="Price">
            From {SITE_FACTS.priceResidentialFrom} {SITE_FACTS.priceResidentialUnit}. Every engagement is scoped and
            priced for your team.
          </FactRow>
          <FactRow label="Covers">
            Threat modelling, prompt injection, agent identity and permissions, human approval for high-risk actions,
            and a red-team exercise on your workflow.
          </FactRow>
          <FactRow label="Does not cover">
            Accredited testing, compliance sign-off, or a promise that an agent cannot be fooled.
          </FactRow>
        </FactList>
        <div className="mt-6 flex flex-col items-start gap-x-8 sm:flex-row">
          <TextLink to={`/programmes#${PROGRAMME.slug}`}>See it in the programme list</TextLink>
          <TextLink to={FREE_LESSON}>Read a free lesson on agent security</TextLink>
        </div>
      </Section>

      <Section aria-labelledby="faq" side={<Heading id="faq">Questions</Heading>}>
        <Faq items={FAQS} structuredData />
      </Section>

      <CtaBand title="Tell us what your agents can reach" to={ENQUIRY}>
        A few lines about the workflow is enough; leave out passwords and anything confidential. We will arrange a call
        to scope it, and only then propose dates and a price.
      </CtaBand>
    </SiteLayout>
  );
};

export default AgentSecurity;
