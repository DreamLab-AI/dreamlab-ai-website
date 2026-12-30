/** Serialise structured data for a <script type="application/ld+json">. */
export const jsonLd = (data: unknown): string => JSON.stringify(data).replace(/</g, "\\u003c");
