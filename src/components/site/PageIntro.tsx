import type { ReactNode } from "react";
import { Container } from "./Section";
import { Eyebrow, Heading, Lede } from "./Type";

export interface PageIntroProps {
  eyebrow?: string;
  /** The page's only h1. */
  title: ReactNode;
  lede?: ReactNode;
  /** Actions or facts under the lede. */
  children?: ReactNode;
  /** Right column from 1024px: a Photo, a FactList. Stacks below on small screens. */
  aside?: ReactNode;
}

/** The standard top of an inner page. */
export const PageIntro = ({ eyebrow, title, lede, children, aside }: PageIntroProps) => (
  <Container className="pb-section pt-[clamp(3rem,2rem+4vw,6rem)]">
    <div className="grid gap-y-stack lg:grid-cols-12 lg:gap-x-12">
      <div className={aside ? "lg:col-span-7" : "lg:col-span-9"}>
        {eyebrow && <Eyebrow className="mb-5">{eyebrow}</Eyebrow>}
        <Heading level={1}>{title}</Heading>
        {lede && <Lede className="mt-6">{lede}</Lede>}
        {children && <div className="mt-8">{children}</div>}
      </div>
      {aside && <div className="min-w-0 lg:col-span-5">{aside}</div>}
    </div>
  </Container>
);
