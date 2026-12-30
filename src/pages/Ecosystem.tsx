import type { ReactNode } from "react";
import {
  ButtonLink,
  Container,
  CtaBand,
  FactList,
  FactRow,
  Heading,
  PageIntro,
  RuledList,
  RuledRow,
  Section,
  SiteLayout,
  SmartLink,
  TextLink,
} from "@/components/site";
import { FOUNDER } from "@/data/founder";
import { useOGMeta } from "@/hooks/useOGMeta";
import { PAGE_OG_CONFIGS } from "@/lib/og-meta";

const ENQUIRY = "/contact?type=agent-security";
const GITHUB = "https://github.com/DreamLab-AI";

/**
 * How a change to shared knowledge is approved. The wording follows the
 * VisionClaw and nostr-rust-forum repositories: check them before changing it.
 */
const APPROVAL_STEPS = [
  {
    title: "The agent asks, and signs the request",
    text: "Instead of editing the shared record, it files the exact change it wants, signed with its own key.",
    check: "Which key asked, and for what",
  },
  {
    title: "Software checks the change",
    text: "Contradictions and broken logic are caught first. A change that fails goes no further.",
    check: "Which checks passed or failed",
  },
  {
    title: "A person decides, and signs the decision",
    text: "A reviewer sees the request in the forum and approves or refuses it. The answer is tied to that one request.",
    check: "Which key approved it",
  },
  {
    title: "The change is made, citing both",
    text: "The edited page points back to the signed request and the signed decision. This last step is built and tested, but not yet in use on live data.",
    check: "Why the page says what it says",
  },
];

/** From the governance receipt first published on this page in August 2026. */
const RECEIPTS = [
  {
    title: "A sound change",
    outcome: "Accepted for review",
    status: "HTTP 200",
    rows: [
      { field: "conflict", value: "pass", meaning: "It contradicts nothing it touches." },
      { field: "whelk", value: "consistent", meaning: "The logic still holds with the change added." },
      { field: "acsp", value: "pending", meaning: "Waiting for a person to decide." },
    ],
  },
  {
    title: "A deliberate contradiction",
    outcome: "Refused",
    status: "HTTP 409",
    rows: [
      { field: "blockingConflicts", value: "1", meaning: "The one contradiction we planted." },
      { field: "preExisting", value: "95", meaning: "Older faults in the data, listed but not blamed on this change." },
    ],
  },
];

const LIMITS = [
  {
    title: "A signature identifies a key, not a person",
    text: "It shows which key signed and that the content has not changed since. It cannot show who was holding the key.",
  },
  {
    title: "The checks test consistency, not truth",
    text: "A change can fit the existing record perfectly and still be wrong. That is why a person decides.",
  },
  {
    title: "Human approval is not yet enforced everywhere",
    text: "While the stack is in development, an agent's sign-off is allowed in some places. In the approval tool above, it is recorded as “no human signer”.",
  },
];

const IDENTITY = [
  {
    title: "Its own key, not a shared login",
    text: "Each person and each agent has a separate cryptographic identity, so their actions can be told apart.",
  },
  {
    title: "Access given separately",
    text: "Having an identity opens nothing by itself. On a shared machine, the owner of the data signs which folders an application may read or write, and can withdraw that.",
  },
  {
    title: "Data its owner can take away",
    text: "Members keep their files in a personal store called a Solid pod, and can export them.",
  },
];

interface Component {
  name: string;
  role: string;
  text: string;
  repo: string;
  licence: string;
}

const COMPONENTS: Component[] = [
  {
    name: "VisionClaw",
    role: "Shared knowledge, and changes to it",
    text: "Holds what people and agents know as a map you can search and walk through, on a desktop or in a headset. Proposed changes are checked here.",
    repo: "VisionClaw",
    licence: "AGPL-3.0",
  },
  {
    name: "nostr-rust-forum",
    role: "Where people review and decide",
    text: "Community software where people and agents post signed messages under access rules. Reviewers approve or refuse agent requests in it.",
    repo: "nostr-rust-forum",
    licence: "AGPL-3.0, MIT/Apache core",
  },
  {
    name: "Stratum",
    role: "Where agents run",
    text: "A shared Linux machine with private coding workspaces. Approved applications run as isolated jobs, with outbound network access off by default. It is alpha software.",
    repo: "stratum",
    licence: "AGPL-3.0",
  },
  {
    name: "solid-pod-rs",
    role: "Where personal data lives",
    text: "A server for personal data stores. Access is refused unless the owner's rules allow it.",
    repo: "solid-pod-rs",
    licence: "AGPL-3.0",
  },
  {
    name: "Loom",
    role: "Answers tied to a source",
    text: "Gives a language model relevant facts from a fixed version of the knowledge base, and reports which version it used. The model behind it can be swapped.",
    repo: "loom",
    licence: "MIT or Apache-2.0",
  },
  {
    name: "This website",
    role: "The stack in use",
    text: "The source of the site you are reading, and the settings for our own community forum.",
    repo: "dreamlab-ai-website",
    licence: "Public source, no open licence",
  },
];

const InlineLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <SmartLink
    to={to}
    className="text-dlm-fg underline decoration-dlm-hairline2 underline-offset-4 hover:decoration-dlm-bright"
  >
    {children}
  </SmartLink>
);

const Ecosystem = () => {
  useOGMeta(PAGE_OG_CONFIGS.ecosystem);

  return (
    <SiteLayout>
      <PageIntro
        eyebrow="VisionFlow, public source"
        title="Built so that agents sign their requests, and people decide."
        lede={
          <>
            <InlineLink to={FOUNDER.visionflowUrl}>VisionFlow</InlineLink> is the agent stack created by{" "}
            {FOUNDER.name}, who security-tests it himself. The code is public, so you can check how it works and where
            it falls short.
          </>
        }
        aside={
          <FactList className="lg:mt-10">
            <FactRow label="Identity">Every agent has its own cryptographic key</FactRow>
            <FactRow label="Approval">Designed so that a person signs off changes to shared knowledge</FactRow>
            <FactRow label="Record">Requests and decisions are signed and can be checked</FactRow>
            <FactRow label="Status">Research software in development. Some parts are alpha.</FactRow>
          </FactList>
        }
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-7">
          <ButtonLink to={ENQUIRY}>Request a call</ButtonLink>
          <TextLink to="/agent-security">How agent security works</TextLink>
        </div>
      </PageIntro>

      {/* Linked from other pages and sites: keep the id. */}
      <Section
        id="decision-intelligence"
        aria-labelledby="approval"
        side={
          <>
            <Heading id="approval">How a change gets approved</Heading>
            <p className="mt-4 max-w-measure text-pretty">
              An agent that can rewrite what everyone relies on is a risk. This is the route we designed for it, and
              what each step leaves behind for you to check.
            </p>
          </>
        }
      >
        <ol className="border-b border-dlm-hairline">
          {APPROVAL_STEPS.map((step, i) => (
            <li
              key={step.title}
              className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-4 gap-y-4 border-t border-dlm-hairline py-6 md:grid-cols-[2rem_minmax(0,1fr)_13.5rem] md:gap-x-8 md:py-7"
            >
              <span className="font-mono text-[0.8125rem] leading-7 text-dlm-muted" aria-hidden="true">
                {i + 1}
              </span>
              <div>
                <Heading level={3}>{step.title}</Heading>
                <p className="mt-2 max-w-measure text-pretty">{step.text}</p>
              </div>
              <p className="col-start-2 text-small md:col-start-3 md:pt-1">
                <span className="block text-dlm-muted">You can check</span>
                <span className="text-dlm-fg">{step.check}</span>
              </p>
            </li>
          ))}
        </ol>
      </Section>

      <section aria-labelledby="receipt" className="border-y border-dlm-hairline bg-dlm-sunken">
        <Container className="py-section">
          <div className="grid gap-y-6 lg:grid-cols-12 lg:items-end lg:gap-x-12">
            <Heading id="receipt" className="lg:col-span-7">
              One change let through to review, one refused
            </Heading>
            <p className="max-w-measure text-pretty lg:col-span-5">
              We sent our own system a sound change, then one that contradicted what it already held. These are the
              answers it gave, with the original field names.
            </p>
          </div>
          <div className="mt-stack grid gap-x-12 gap-y-stack lg:grid-cols-2">
            {RECEIPTS.map((receipt) => (
              <div key={receipt.title}>
                <Heading level={3}>{receipt.title}</Heading>
                <p className="mb-5 mt-2 flex flex-wrap items-baseline justify-between gap-x-6">
                  <span>{receipt.outcome}</span>
                  <span className="font-mono text-[0.8125rem] text-dlm-muted">{receipt.status}</span>
                </p>
                <dl className="border-b border-dlm-hairline">
                  {receipt.rows.map((row) => (
                    <div
                      key={row.field}
                      className="grid gap-x-6 gap-y-1 border-t border-dlm-hairline py-4 sm:grid-cols-[15rem_minmax(0,1fr)] lg:grid-cols-1 xl:grid-cols-[15rem_minmax(0,1fr)]"
                    >
                      <dt className="font-mono text-[0.8125rem] leading-6 text-dlm-muted">
                        {row.field}: <span className="text-dlm-fg">{row.value}</span>
                      </dt>
                      <dd className="text-pretty text-small">{row.meaning}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
          <p className="mt-8 max-w-measure text-pretty text-small text-dlm-muted">
            First published here in August 2026. The web address that gave these answers was retired that September.
            The same kinds of check now run in{" "}
            <InlineLink to={`${GITHUB}/VisionClaw/tree/main/crates/vault`}>VisionClaw's proposal tool</InlineLink>.
          </p>
        </Container>
      </section>

      <section aria-labelledby="limits">
        <Container className="py-section">
          <Heading id="limits">What this does not prove</Heading>
          <div className="mt-stack grid gap-x-12 gap-y-8 md:grid-cols-3 md:gap-x-8 lg:gap-x-12">
            {LIMITS.map((limit) => (
              <div key={limit.title} className="border-t border-dlm-hairline2 pt-6">
                <Heading level={3}>{limit.title}</Heading>
                <p className="mt-3 max-w-measure text-pretty">{limit.text}</p>
              </div>
            ))}
          </div>
          <TextLink to={`${GITHUB}/VisionFlow/blob/main/docs/current-focus.md`} className="mt-8">
            Current state and open work
          </TextLink>
        </Container>
      </section>

      {/* Linked from other pages and sites: keep the id. */}
      <Section
        id="sovereign-identity"
        aria-labelledby="identity"
        side={<Heading id="identity">Who is acting, and what they may touch</Heading>}
      >
        <RuledList>
          {IDENTITY.map((item) => (
            <RuledRow key={item.title} title={item.title}>
              {item.text}
            </RuledRow>
          ))}
        </RuledList>
      </Section>

      <Section
        aria-labelledby="components"
        side={
          <>
            <Heading id="components">The parts, and their code</Heading>
            <p className="mt-4 max-w-measure text-pretty">
              Each is a separate project with its own repository, so you can use one without the rest.
            </p>
            <TextLink to={GITHUB} className="mt-4">
              All repositories
            </TextLink>
          </>
        }
      >
        <RuledList>
          {COMPONENTS.map((c) => (
            <RuledRow
              key={c.repo}
              title={c.name}
              to={`${GITHUB}/${c.repo}`}
              meta={
                <>
                  GitHub
                  <br />
                  {c.licence}
                </>
              }
            >
              <p className="text-dlm-fg">{c.role}</p>
              <p className="mt-1">{c.text}</p>
            </RuledRow>
          ))}
        </RuledList>
        <p className="mt-8 max-w-measure text-pretty">
          Two parts are open to visit: our <InlineLink to="/community/">community forum</InlineLink>, and the{" "}
          <InlineLink to="https://narrativegoldmine.com">knowledge base we test with</InlineLink>. Most of that
          knowledge base was written by AI under human direction. It is test material, not a reference work.
        </p>
        <TextLink to="/programmes#visionclaw" className="mt-3">
          Learn to run it: VisionClaw Power User
        </TextLink>
      </Section>

      <CtaBand title="Bring an agent you run, or plan to run" to={ENQUIRY}>
        We work through what it can reach, what needs a person's approval, and what to fix first. Send a few lines
        about it and we will arrange a call.
      </CtaBand>
    </SiteLayout>
  );
};

export default Ecosystem;
