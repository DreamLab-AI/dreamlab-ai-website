import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown } from "lucide-react";
import { npubEncode } from "nostr-tools/nip19";
import { useForm } from "react-hook-form";
import { useLocation } from "react-router";
import { z } from "zod";
import { EmailSignupForm } from "@/components/EmailSignupForm";
import {
  Button,
  Container,
  Eyebrow,
  FactList,
  FactRow,
  Heading,
  Lede,
  RuledList,
  Section,
  SiteLayout,
  SmartLink,
} from "@/components/site";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FOUNDER } from "@/data/founder";
import { PROGRAMMES } from "@/data/programmes";
import { SITE_FACTS } from "@/data/site-facts";
import { useOGMeta } from "@/hooks/useOGMeta";
import { contactFormSchema } from "@/lib/formSchemas";
import {
  buildEnquiryRumor,
  generateEphemeralIdentity,
  publishGiftWrap,
  publishMonitorCopy,
  wrapDm,
} from "@/lib/nostr";
import { PAGE_OG_CONFIGS } from "@/lib/og-meta";
import { cn } from "@/lib/utils";

// Enquiries are delivered to the site operator as an anonymous, end-to-end
// encrypted NIP-17 gift-wrapped DM (ADR-041), the same ingress the signup form
// uses. The relay stores the encrypted event, which only the recipients' keys can
// open; success is gated on the relay OK-true so a rejected publish never shows
// a false success.
const RELAY_URL = import.meta.env.VITE_RELAY_URL || "";
const ADMIN_PUBKEY = import.meta.env.VITE_ADMIN_PUBKEY || "";
const MONITOR_PUBKEY = import.meta.env.VITE_MONITOR_PUBKEY || "";
const ENQUIRY_SUBJECT = "dreamlab website enquiry";

/**
 * What an enquiry is about. The value travels in the encrypted DM as
 * `engagement_type` and is read by a person. Links can pre-select one with
 * `/contact?type=<value>`. Mirrored by scripts/lib/enquiry-topic.mjs.
 */
const ENQUIRY_TYPES = [
  { value: "residential", label: "Residential programme" },
  { value: "agent-security", label: "AI agent security" },
  { value: "sme-sprint", label: "SME sprint" },
  { value: "ktp", label: "KTP partnership" },
  { value: "lab-visit", label: "Lab visit" },
  { value: "venture-lab", label: "Ventures" },
  { value: "privacy", label: "Privacy or data request" },
  { value: "other", label: "Something else" },
] as const;

const formSchema = contactFormSchema.extend({
  consent: z.boolean().refine((ticked) => ticked, {
    error: "Please tick the box so we can use your details to reply",
  }),
});

type FormValues = z.infer<typeof formSchema>;

const EMPTY: FormValues = { name: "", email: "", projectType: "", message: "", consent: false };

type Outcome =
  | { state: "idle" }
  | { state: "sent"; values: FormValues; programme?: string }
  | { state: "failed"; reason: "rejected" | "unavailable" };

/** dreamlab's public Nostr identity: the key the form already encrypts to. */
const ADMIN_NPUB = (() => {
  try {
    return ADMIN_PUBKEY ? npubEncode(ADMIN_PUBKEY) : "";
  } catch {
    return "";
  }
})();

const NEXT_STEPS = [
  { title: "You write a few lines", text: "Say what you want to build, fix or understand, and who would be involved." },
  { title: "We reply by email", text: "Usually within two working days, to answer you or arrange a call." },
  { title: "We scope it together", text: "Only after that do we propose a programme and a price." },
];

const inlineLink = "text-dlm-fg underline decoration-dlm-hairline2 underline-offset-4 hover:decoration-dlm-bright";
const control = "h-12 rounded-control border-white/40 bg-dlm-field px-4 text-base text-dlm-fg md:text-base";
const labelText = "text-small font-medium text-dlm-fg";
const errorText = "text-small font-normal text-red-400";

const EmailLink = ({ className }: { className?: string }) => (
  <SmartLink to={`mailto:${SITE_FACTS.email}`} className={cn(inlineLink, className)}>
    {SITE_FACTS.email}
  </SmartLink>
);

/** Focus an outcome panel when it appears: sending disables or removes the focused button. */
const useFocusOnMount = () => {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => panel.current?.focus(), []);
  return panel;
};

/** Replaces the form once the relay has accepted the message. */
const SentPanel = ({
  values,
  programme,
  onAgain,
}: {
  values: FormValues;
  programme?: string;
  onAgain: () => void;
}) => {
  const panel = useFocusOnMount();

  return (
    <div
      ref={panel}
      role="group"
      aria-labelledby="form-heading"
      tabIndex={-1}
      className="border-t-2 border-dlm-action pt-8 focus:outline-none"
    >
      <Heading id="form-heading">Your message has been sent</Heading>
      <p className="mt-4 max-w-measure text-pretty">
        We usually reply within two working days, to the email address below. If it is wrong, or you hear nothing,
        write to <EmailLink />.
      </p>
      <h3 className="mb-4 mt-10 text-small font-medium text-dlm-muted">What you sent</h3>
      <FactList>
        <FactRow label="Name">{values.name}</FactRow>
        <FactRow label="Reply to">
          <span className="break-words">{values.email}</span>
        </FactRow>
        <FactRow label="About">{ENQUIRY_TYPES.find((t) => t.value === values.projectType)?.label}</FactRow>
        {programme && <FactRow label="Programme">{programme}</FactRow>}
        <FactRow label="Message">
          <span className="whitespace-pre-wrap break-words">{values.message}</span>
        </FactRow>
      </FactList>
      <p className="mt-4 text-small text-dlm-muted">
        This summary is only on this page. Copy it if you want to keep it.
      </p>
      <Button variant="secondary" className="mt-8" onClick={onAgain}>
        Send another message
      </Button>
    </div>
  );
};

const FailedPanel = ({ reason }: { reason: "rejected" | "unavailable" }) => (
  <div ref={useFocusOnMount()} role="alert" tabIndex={-1} className="border-l-2 border-red-400 pl-5 focus:outline-none">
    <p className="font-medium text-dlm-fg">Your message was not sent</p>
    <p className="mt-1 text-pretty text-small">
      {reason === "unavailable"
        ? "The form is not available at the moment. "
        : "We could not confirm delivery. What you wrote is still here, so you can try again. "}
      You can also email <EmailLink />.
    </p>
  </div>
);

const EnquiryForm = () => {
  const { search } = useLocation();
  const [programme, setProgramme] = useState<string>();
  const [outcome, setOutcome] = useState<Outcome>({ state: "idle" });
  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues: EMPTY });
  const { isSubmitting, errors } = form.formState;
  const errorCount = Object.keys(errors).length;

  // Links carry the offer (?type=) and, from /programmes, the programme (?programme=<slug>).
  useEffect(() => {
    const params = new URLSearchParams(search);
    const type = params.get("type");
    if (type && ENQUIRY_TYPES.some((t) => t.value === type)) form.setValue("projectType", type);
    setProgramme(PROGRAMMES.find((p) => p.slug === params.get("programme"))?.title);
  }, [search, form]);

  const onSubmit = async (data: FormValues) => {
    setOutcome({ state: "idle" });

    // Degrade gracefully if the ingress isn't configured for this build.
    if (!RELAY_URL || !ADMIN_PUBKEY) {
      setOutcome({ state: "failed", reason: "unavailable" });
      return;
    }

    // Do NOT log submitted form data (PII) or the raw relay message (an OK-false
    // reason can leak internal relay/whitelist detail). Success is gated strictly
    // on the relay OK-true, mirroring EmailSignupForm (ADR-041 D4).
    try {
      // One-shot ephemeral sender key: minted, used once, then discarded. The
      // sender is anonymous and unlinkable across submissions.
      const identity = generateEphemeralIdentity();
      const rumor = buildEnquiryRumor({
        name: data.name,
        email: data.email,
        engagementType: data.projectType,
        hasConsent: data.consent,
        // First, so it also shows in the short excerpt of the nightly summary.
        message: programme ? `Programme: ${programme}\n\n${data.message}` : data.message,
        source: "website_contact_form",
        pageUrl: window.location.href,
      });
      const wrap = wrapDm(rumor.content, identity.sk, ADMIN_PUBKEY, ENQUIRY_SUBJECT);
      const result = await publishGiftWrap(RELAY_URL, wrap, { authSk: identity.sk });

      if (!result.ok) {
        setOutcome({ state: "failed", reason: "rejected" });
        return;
      }

      void publishMonitorCopy(RELAY_URL, rumor.content, identity.sk, MONITOR_PUBKEY, ADMIN_PUBKEY, ENQUIRY_SUBJECT);
      setOutcome({ state: "sent", values: data, programme });
      form.reset(EMPTY);
    } catch {
      setOutcome({ state: "failed", reason: "rejected" });
    }
  };

  if (outcome.state === "sent") {
    return (
      <SentPanel
        values={outcome.values}
        programme={outcome.programme}
        onAgain={() => setOutcome({ state: "idle" })}
      />
    );
  }

  return (
    <Form {...form}>
      <Heading id="form-heading" size={3}>
        Send a message
      </Heading>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
        aria-labelledby="form-heading"
        className="mt-6 space-y-6 border-t border-dlm-hairline pt-8"
      >
        <div className="grid gap-6 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={labelText}>Name</FormLabel>
                <FormControl>
                  <Input autoComplete="name" className={control} {...field} disabled={isSubmitting} />
                </FormControl>
                <FormMessage className={errorText} />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={labelText}>Email</FormLabel>
                <FormControl>
                  <Input type="email" autoComplete="email" className={control} {...field} disabled={isSubmitting} />
                </FormControl>
                <FormMessage className={errorText} />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="projectType"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={labelText}>What is this about?</FormLabel>
              <div className="relative">
                <FormControl>
                  <select
                    className={cn(
                      control,
                      "w-full appearance-none border pr-12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-dlm-base disabled:opacity-50 [&>option]:bg-dlm-raised",
                    )}
                    {...field}
                    disabled={isSubmitting}
                  >
                    <option value="" disabled>
                      Choose a topic
                    </option>
                    {ENQUIRY_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </FormControl>
                <ChevronDown
                  className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-dlm-muted"
                  aria-hidden="true"
                />
              </div>
              <FormMessage className={errorText} />
            </FormItem>
          )}
        />

        {programme && (
          <div className="flex items-end justify-between gap-6">
            <div>
              <p className={labelText}>Programme you are asking about</p>
              <p className="mt-2 text-pretty text-small">{programme}</p>
            </div>
            <button
              type="button"
              onClick={() => setProgramme(undefined)}
              disabled={isSubmitting}
              aria-label={`Remove ${programme}`}
              className="-mb-3 min-h-11 shrink-0 text-small text-dlm-bright underline-offset-4 hover:underline"
            >
              Remove
            </button>
          </div>
        )}

        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={labelText}>Message</FormLabel>
              <FormControl>
                <Textarea
                  rows={6}
                  className={cn(control, "h-auto min-h-40 py-3 leading-relaxed")}
                  {...field}
                  disabled={isSubmitting}
                />
              </FormControl>
              <FormMessage className={errorText} />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="consent"
          render={({ field: { value, onChange, ...field } }) => (
            <FormItem>
              <div className="flex items-start gap-3">
                <FormControl>
                  <Checkbox
                    {...field}
                    checked={value}
                    onCheckedChange={(ticked) => onChange(ticked === true)}
                    disabled={isSubmitting}
                    className="relative mt-0.5 h-5 w-5 border-white/40 after:absolute after:-inset-3"
                  />
                </FormControl>
                <div className="text-small">
                  <FormLabel className="cursor-pointer text-small font-normal text-dlm-body">
                    dreamlab may use these details to reply to me.
                  </FormLabel>{" "}
                  <span className="text-dlm-muted">
                    Your message reaches our operator and inbox monitor, and local AI may suggest a topic to help us
                    review it. See the{" "}
                    <SmartLink to="/privacy" className={inlineLink}>
                      privacy policy
                    </SmartLink>
                    .
                  </span>
                </div>
              </div>
              <FormMessage className={errorText} />
            </FormItem>
          )}
        />

        {outcome.state === "failed" && <FailedPanel reason={outcome.reason} />}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          <Button type="submit" disabled={isSubmitting} className="shrink-0">
            {isSubmitting ? "Sending…" : "Send message"}
          </Button>
          <p className="max-w-measure text-pretty text-small text-dlm-muted">
            Encrypted in your browser before it is sent. Our relay stores the encrypted message, and only the
            recipients' keys can read it.
          </p>
        </div>
        <p role="alert" className={cn(errorText, "empty:hidden")}>
          {errorCount > 0 &&
            (errorCount === 1 ? "One field above needs your attention." : `${errorCount} fields above need your attention.`)}
        </p>
      </form>
    </Form>
  );
};

const NostrAddress = () => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ADMIN_NPUB);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the npub stays visible to select by hand */
    }
  };
  const action = "inline-flex min-h-11 items-center text-small font-medium text-dlm-bright underline-offset-4 hover:underline";

  return (
    <>
      <code className="mt-4 block break-all font-mono text-[0.8125rem] leading-6 text-dlm-fg">{ADMIN_NPUB}</code>
      <div className="mt-1 flex flex-wrap gap-x-6">
        <button type="button" onClick={copy} className={action}>
          <span aria-live="polite">{copied ? "Copied" : "Copy address"}</span>
        </button>
        <a href={`nostr:${ADMIN_NPUB}`} className={action} style={{ display: "inline-flex" }}>
          Open in your Nostr app
        </a>
      </div>
    </>
  );
};

const Contact = () => {
  useOGMeta(PAGE_OG_CONFIGS.contact);

  return (
    <SiteLayout>
      {/* Two columns from 1024px; on small screens the form comes before the details. */}
      <Container className="grid gap-y-stack pb-section pt-[clamp(2.5rem,1.5rem+3vw,4rem)] lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-12">
        <div className="lg:col-span-5">
          <Eyebrow className="mb-5">Contact</Eyebrow>
          <Heading level={1}>Tell us what you're working on</Heading>
          <Lede className="mt-6">
            A few lines are enough. Use the form, or email <EmailLink />.
          </Lede>
        </div>

        <section aria-labelledby="form-heading" className="min-w-0 lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:pt-10">
          <EnquiryForm />
        </section>

        <div className="space-y-stack lg:col-span-5">
          <section aria-labelledby="who">
            <Heading id="who" size={3}>
              Who you are writing to
            </Heading>
            <div className="mt-5 flex items-start gap-5">
              <img
                src={FOUNDER.portrait.src}
                alt={FOUNDER.portrait.alt}
                width={96}
                height={96}
                className="h-24 w-24 shrink-0 rounded-frame object-cover"
              />
              <div>
                <p className="font-medium text-dlm-fg">{FOUNDER.name}</p>
                <p className="text-small">{FOUNDER.role}</p>
                <address className="mt-2 text-small not-italic text-dlm-muted">
                  {SITE_FACTS.house}
                  <br />
                  {SITE_FACTS.locality}
                </address>
              </div>
            </div>
          </section>

          <section aria-labelledby="next">
            <Heading id="next" size={3}>
              What happens next
            </Heading>
            <ol className="mt-5 border-b border-dlm-hairline">
              {NEXT_STEPS.map((step, i) => (
                <li key={step.title} className="grid grid-cols-[2rem_minmax(0,1fr)] border-t border-dlm-hairline py-4">
                  <span className="font-mono text-[0.8125rem] leading-7 text-dlm-muted" aria-hidden="true">
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-medium text-dlm-fg">{step.title}</p>
                    <p className="text-pretty text-small">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </Container>

      <Section aria-labelledby="channels" side={<Heading id="channels">Other ways to reach us</Heading>}>
        <RuledList>
          {ADMIN_NPUB && (
            <li className="border-t border-dlm-hairline py-6">
              <h3 className="text-heading text-dlm-fg">Message us on Nostr</h3>
              <p className="mt-2 max-w-measure text-pretty">
                Send an encrypted direct message from any Nostr app, such as Amethyst, Damus or Primal, to this address.
              </p>
              <NostrAddress />
            </li>
          )}
          <li className="border-t border-dlm-hairline py-6">
            <h3 className="text-heading text-dlm-fg">Ask in the community</h3>
            <p className="mt-2 max-w-measure text-pretty">
              Ask in the open on the{" "}
              <SmartLink to="/community/" className={inlineLink}>
                dreamlab community forum
              </SmartLink>
              , which also runs on Nostr.
            </p>
          </li>
        </RuledList>
      </Section>

      <Section
        aria-labelledby="updates"
        side={
          <>
            <Heading id="updates">Occasional updates</Heading>
            <p className="mt-4 max-w-measure text-pretty">
              News by email about our projects and opportunities. This is separate from the message form.
            </p>
          </>
        }
      >
        <EmailSignupForm />
      </Section>
    </SiteLayout>
  );
};

export default Contact;
