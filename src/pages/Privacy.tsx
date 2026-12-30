import type { ReactNode } from "react";
import { FactList, FactRow, Heading, PageIntro, Section, SiteLayout, SmartLink } from "@/components/site";
import { SITE_FACTS } from "@/data/site-facts";
import { useOGMeta } from "@/hooks/useOGMeta";
import { PAGE_OG_CONFIGS } from "@/lib/og-meta";

const PRIVACY_ENQUIRY = "/contact?type=privacy";

const SECTIONS = [
  { id: "who", label: "Who we are" },
  { id: "contact-form", label: "The contact form" },
  { id: "updates", label: "Signing up for updates" },
  { id: "chat", label: "Talk to AI" },
  { id: "inbox", label: "What happens in our inbox" },
  { id: "storage", label: "Storage and deletion" },
  { id: "website", label: "Your browser and this website" },
  { id: "rights", label: "Your rights" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

const inText = "text-dlm-fg underline decoration-dlm-hairline2 underline-offset-4 hover:decoration-dlm-bright";

/** One headed part of the document, addressable from the index. */
const Part = ({ id, children }: { id: SectionId; children: ReactNode }) => (
  <section
    id={id}
    aria-labelledby={`${id}-heading`}
    className="border-t border-dlm-hairline pt-8 first:border-t-0 first:pt-0"
  >
    <Heading id={`${id}-heading`} size={3}>
      {SECTIONS.find((s) => s.id === id)?.label}
    </Heading>
    <div className="mt-4 max-w-measure space-y-4 text-pretty">{children}</div>
  </section>
);

const Privacy = () => {
  useOGMeta(PAGE_OG_CONFIGS.privacy);

  return (
    <SiteLayout>
      <PageIntro
        eyebrow="Privacy policy"
        title="Privacy"
        lede="What this website sends, who can read it, where it goes and how to have it removed."
      >
        <p className="font-mono text-small text-dlm-muted">Last updated: 30 December 2026</p>
      </PageIntro>

      <Section
        side={
          <nav aria-label="On this page">
            <p className="mb-2 text-small font-medium text-dlm-fg">On this page</p>
            <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-1">
              {SECTIONS.map((s) => (
                <li key={s.id}>
                  <SmartLink
                    to={`#${s.id}`}
                    className="flex min-h-11 items-center text-small text-dlm-body transition-colors hover:text-dlm-fg"
                  >
                    {s.label}
                  </SmartLink>
                </li>
              ))}
            </ul>
          </nav>
        }
      >
        <div className="space-y-12">
          <Part id="who">
            <p>
              This site is run by dreamlab AI Consulting Ltd, {SITE_FACTS.house}, {SITE_FACTS.locality}. For anything
              about your data,{" "}
              <SmartLink to={PRIVACY_ENQUIRY} className={inText}>
                send us a privacy request
              </SmartLink>{" "}
              or email{" "}
              <SmartLink to={`mailto:${SITE_FACTS.email}`} className={inText}>
                {SITE_FACTS.email}
              </SmartLink>
              .
            </p>
          </Part>

          <Part id="contact-form">
            <p>
              The form sends your name, email address, type of enquiry and message, the programme you came from if a link
              named one, the page address, the time and a record of your consent.
            </p>
            <p>
              Your browser encrypts it before it leaves, as a direct message over the Nostr protocol (a NIP-17
              gift-wrapped message), signed with a one-off key. It goes through our message relay to the site operator.
              A second encrypted copy goes to a monitoring inbox that the operator reads.
            </p>
            <p>
              We use what you send to reply to you and to discuss the work you asked about. We do this on the basis of
              your consent, which you give when you send the form.
            </p>
          </Part>

          <Part id="updates">
            <p>
              The updates form on the contact page works the same way. Your email address, your name if you give it and your consent are
              encrypted in your browser and sent to the site operator, with a copy to the monitoring inbox.
            </p>
            <p>
              We use the address to send you news about our projects, opportunities and services. We do not share it
              with third parties. To stop receiving updates, reply asking us to stop, or{" "}
              <SmartLink to={PRIVACY_ENQUIRY} className={inText}>
                send a privacy request
              </SmartLink>
              .
            </p>
          </Part>

          <Part id="chat">
            <p>
              The chat button opens a conversation with an AI assistant. It is software, not a person, and it can be
              wrong. Check anything that matters with us, and do not type passwords, secrets or sensitive personal
              information into it.
            </p>
            <p>
              Each question is encrypted in your browser to the assistant's key and sent through our message relay. A
              copy of each question is also encrypted to the monitoring inbox that the operator reads.
            </p>
            <p>
              Replies come back encrypted to your session, through two public relays run by other organisations:
              relay.damus.io and relay.primal.net. Your browser connects to them when you send your first message.
              Relay operators cannot read the text, but they can see your IP address and when messages move.
            </p>
            <p>
              If you use a Nostr browser extension and choose to share your public key, the chat asks the extension for it
              and sends it with your questions, marked as unverified.
            </p>
            <FactList>
              <FactRow label="Session key">
                A new one each time, held in memory and discarded when you close the chat.
              </FactRow>
              <FactRow label="On your screen">
                The conversation is not saved in your browser. Reloading or closing the tab clears it.
              </FactRow>
              <FactRow label="On relays">Encrypted messages can stay on the relays after your session ends.</FactRow>
              <FactRow label="Limits">
                Up to 12 questions per session and 5,000 characters per message, one question at a time. The chat waits
                30 seconds for a reply.
              </FactRow>
            </FactList>
          </Part>

          <Part id="inbox">
            <p>
              A scheduled job reads the monitoring inbox and sends the operator an encrypted summary of new messages.
              For each one it can include your name, email address, enquiry type and the first 160 characters of what
              you wrote.
            </p>
            <p>
              It may use a locally hosted AI model to suggest a topic for an enquiry and to flag missing information.
              That model receives up to 1,500 characters of your message and your selected topic, without the name or
              email fields, although anything you write in the message itself is included. It does not reply to you or
              change your selection, and this tagging does not send your enquiry to a public AI service. Privacy
              requests are not sent to it.
            </p>
          </Part>

          <Part id="storage">
            <p>
              Messages from the forms and the chat are held on the relays as encrypted messages. We decrypt our copies
              to read and answer them, so what you send does exist in readable form in our inbox and in the summaries
              described above. We take technical and organisational measures to protect it against unauthorised access,
              alteration, disclosure or destruction.
            </p>
            <p>
              We keep your details only as long as we need them for the purpose you gave them for, or until you ask us
              to delete them. To have a message erased,{" "}
              <SmartLink to={PRIVACY_ENQUIRY} className={inText}>
                send a privacy or data request
              </SmartLink>{" "}
              and the site operator will remove it by hand. If you cannot use the form (it needs JavaScript), email{" "}
              {SITE_FACTS.email}. We cannot delete copies held by relays that other organisations run.
            </p>
          </Part>

          <Part id="website">
            <p>
              The code for these pages sets no cookies and includes no analytics or advertising trackers. It uses your
              browser's own storage to remember your progress through the free workshops and, for the length of a visit,
              to restore the page you asked for.
            </p>
            <p>
              The site is hosted on GitHub Pages and our relay runs on Cloudflare. Like any host, they receive your IP
              address when your browser connects. The{" "}
              <SmartLink to="/community/" className={inText}>
                community forum
              </SmartLink>{" "}
              is a separate application with its own accounts and storage, and this page does not describe it.
            </p>
          </Part>

          <Part id="rights">
            <p>Under UK GDPR you can ask us for:</p>
            <ul className="list-disc space-y-1 pl-5 marker:text-dlm-muted">
              <li>access to your personal data</li>
              <li>correction of anything inaccurate</li>
              <li>erasure (Article 17, the "right to be forgotten")</li>
              <li>an end to processing you consented to, by withdrawing that consent</li>
            </ul>
            <p>
              You can also complain to the{" "}
              <SmartLink to="https://ico.org.uk/make-a-complaint/" className={inText}>
                Information Commissioner's Office
              </SmartLink>
              .
            </p>
          </Part>
        </div>
      </Section>
    </SiteLayout>
  );
};

export default Privacy;
