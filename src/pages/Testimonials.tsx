import { CtaBand, Heading, PageIntro, Quote, Section, SiteLayout } from "@/components/site";
import { TESTIMONIALS, WORKS_WITH, testimonialDetail, testimonialsById } from "@/data/testimonials";
import { useOGMeta } from "@/hooks/useOGMeta";
import { PAGE_OG_CONFIGS } from "@/lib/og-meta";

/** The two specific accounts from outside the company lead the page. */
const LEAD_IDS = ["google-local-guide-2026-10", "viv-andrews"];
const [FIRST, ...REST] = [
  ...testimonialsById(LEAD_IDS),
  ...TESTIMONIALS.filter((t) => !LEAD_IDS.includes(t.id) && !(t.id in WORKS_WITH)),
];
const CONNECTED = testimonialsById(Object.keys(WORKS_WITH));

const Testimonials = () => {
  useOGMeta(PAGE_OG_CONFIGS.testimonials);

  return (
    <SiteLayout>
      <PageIntro
        eyebrow="Testimonials"
        title="What people have said"
        lede="A short list, in their own words. Where someone also works with dreamlab, we say so beside their name."
      />

      <Section aria-labelledby="outside">
        <Heading id="outside">From outside dreamlab</Heading>
        <div className="mt-stack grid gap-y-10 lg:grid-cols-12 lg:gap-x-12">
          {FIRST && (
            <Quote name={FIRST.name} detail={testimonialDetail(FIRST)} className="lg:col-span-7">
              {FIRST.quote}
            </Quote>
          )}
          <div className="divide-y divide-dlm-hairline border-t border-dlm-hairline pt-10 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
            {REST.map((t) => (
              <Quote key={t.id} name={t.name} detail={testimonialDetail(t)} className="py-10 first:pt-0 last:pb-0">
                {t.quote}
              </Quote>
            ))}
          </div>
        </div>
      </Section>

      <Section
        aria-labelledby="connected"
        side={
          <>
            <Heading id="connected">From people who work with dreamlab</Heading>
            <p className="mt-4 max-w-measure text-pretty">
              They know the company from the inside. Read these with that in mind.
            </p>
          </>
        }
      >
        <ul className="divide-y divide-dlm-hairline">
          {CONNECTED.map((t) => (
            <li key={t.id} className="py-10 first:pt-0 last:pb-0">
              <Quote name={t.name} detail={testimonialDetail(t)}>
                {t.quote}
              </Quote>
            </li>
          ))}
        </ul>
      </Section>

      <CtaBand title="Bring a problem of your own" to="/contact?type=residential">
        Send a few lines about what your team is trying to build. We will arrange a call to scope it.
      </CtaBand>
    </SiteLayout>
  );
};

export default Testimonials;
