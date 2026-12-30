import type { ReactNode } from "react";
import { SITE_FACTS } from "@/data/site-facts";
import { ButtonLink } from "./Button";
import { REQUEST_A_CALL } from "./nav";
import { Container } from "./Section";
import { SmartLink } from "./SmartLink";
import { Heading } from "./Type";

export interface CtaBandProps {
  title: string;
  /** One or two sentences: what happens after they get in touch. */
  children?: ReactNode;
  /** Carries the offer into the form, e.g. "/contact?type=sme-sprint". */
  to?: string;
}

/** The closing call to action. One per page, last thing before the footer. */
export const CtaBand = ({ title, children, to = REQUEST_A_CALL.to }: CtaBandProps) => (
  <section className="border-t border-dlm-hairline bg-dlm-raised" aria-labelledby="cta-heading">
    <Container className="grid gap-y-8 py-section lg:grid-cols-12 lg:items-end lg:gap-x-12">
      <div className="lg:col-span-7">
        <Heading id="cta-heading">{title}</Heading>
        {children && <p className="mt-4 max-w-measure text-pretty text-read text-dlm-body">{children}</p>}
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6 lg:col-span-5 lg:justify-end">
        <ButtonLink to={to}>{REQUEST_A_CALL.label}</ButtonLink>
        <SmartLink
          to={`mailto:${SITE_FACTS.email}`}
          className="inline-flex min-h-11 items-center justify-center text-small text-dlm-fg underline decoration-dlm-hairline2 underline-offset-4 hover:decoration-dlm-bright"
        >
          {SITE_FACTS.email}
        </SmartLink>
      </div>
    </Container>
  </section>
);
