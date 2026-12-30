import { FOUNDER } from "@/data/founder";
import { SITE_FACTS } from "@/data/site-facts";
import { COMMUNITY, PRIMARY_NAV, SECONDARY_NAV, SOCIAL_NAV, type NavItem } from "./nav";
import { Container } from "./Section";
import { SmartLink } from "./SmartLink";

const link = "flex min-h-11 items-center text-small text-dlm-body transition-colors hover:text-dlm-fg";

const LinkColumn = ({ title, items }: { title: string; items: readonly NavItem[] }) => (
  <div>
    <h2 className="mb-2 text-small font-medium text-dlm-fg">{title}</h2>
    <ul>
      {items.map((item) => (
        <li key={item.to}>
          <SmartLink to={item.to} className={link}>
            {item.label}
          </SmartLink>
        </li>
      ))}
    </ul>
  </div>
);

/** The one footer: where we are, how to write to us, and a link to every page. */
export const SiteFooter = () => (
  <footer className="border-t border-dlm-hairline bg-dlm-sunken">
    <Container className="pb-24 pt-14 lg:pb-14 lg:pt-20">
      <div className="grid gap-y-12 lg:grid-cols-12 lg:gap-x-12">
        <div className="lg:col-span-5">
          <p className="text-heading text-dlm-fg">dreamlab AI</p>
          <address className="mt-3 text-small not-italic text-dlm-body">
            {SITE_FACTS.house}
            <br />
            {SITE_FACTS.locality}
          </address>
          <SmartLink
            to={`mailto:${SITE_FACTS.email}`}
            className="mt-2 inline-flex min-h-11 items-center text-small text-dlm-bright underline-offset-4 hover:underline"
          >
            {SITE_FACTS.email}
          </SmartLink>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:col-span-7">
          <LinkColumn title="Work with us" items={PRIMARY_NAV} />
          <LinkColumn title="More" items={[...SECONDARY_NAV, COMMUNITY]} />
          <LinkColumn title="Elsewhere" items={SOCIAL_NAV} />
        </nav>
      </div>
      <div className="mt-14 border-t border-dlm-hairline pt-6 text-small text-dlm-muted">
        <p className="max-w-4xl text-pretty">
          {FOUNDER.name}, Founder, co-chairs the W3C Semantic Agent Communication Community Group and sits on BSI
          committee IST/31 (Immersive Technologies). These are his own roles.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-6">
          <p>&copy; {new Date().getFullYear()} dreamlab AI Consulting Ltd</p>
          <SmartLink to="/privacy" className={link}>
            Privacy
          </SmartLink>
        </div>
      </div>
    </Container>
  </footer>
);
