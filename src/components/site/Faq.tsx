import { Plus } from "lucide-react";
import { jsonLd } from "@/lib/json-ld";

export interface FaqItem {
  q: string;
  a: string;
}

/**
 * Questions as native details/summary. With `structuredData` it also emits
 * FAQPage JSON-LD from the same items, so markup and visible answers cannot
 * drift apart. Use that once per page.
 */
export const Faq = ({ items, structuredData }: { items: readonly FaqItem[]; structuredData?: boolean }) => (
  <div className="border-b border-dlm-hairline">
    {structuredData && (
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: items.map(({ q, a }) => ({
              "@type": "Question",
              name: q,
              acceptedAnswer: { "@type": "Answer", text: a },
            })),
          }),
        }}
      />
    )}
    {items.map(({ q, a }) => (
      <details key={q} className="group border-t border-dlm-hairline">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 text-read font-medium text-dlm-fg transition-colors hover:text-dlm-bright [&::-webkit-details-marker]:hidden">
          {q}
          <Plus
            className="h-5 w-5 shrink-0 text-dlm-bright transition-transform group-open:rotate-45"
            aria-hidden="true"
          />
        </summary>
        <p className="max-w-measure text-pretty pb-6 text-read text-dlm-body">{a}</p>
      </details>
    ))}
  </div>
);
