// Workshop markdown, rendered on the design tokens. The sanitising pipeline is
// rehype-raw then rehype-sanitize; anything added here runs after it.
import { isValidElement, type ReactNode } from "react";
import ReactMarkdown, { type Components, type Options } from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import { Diagram } from "@/components/Diagram";
import { SmartLink } from "@/components/site";

// Allow the collapsible <details>/<summary> blocks used by workshop markdown,
// while keeping everything else within rehype-sanitize's default safe schema.
const markdownSanitizeSchema = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), "details", "summary"],
  attributes: {
    ...defaultSchema.attributes,
    code: [...(defaultSchema.attributes?.code ?? []), ["className", /^language-./]],
  },
};

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

const textOf = (node: HastNode): string => node.value ?? (node.children ?? []).map(textOf).join("");

/** GitHub-style ids on headings, so the in-page links written in lessons work. */
const rehypeHeadingIds = () => (tree: HastNode) => {
  const seen = new Map<string, number>();
  const visit = (node: HastNode) => {
    if (/^h[1-6]$/.test(node.tagName ?? "")) {
      const slug = textOf(node)
        .trim()
        .toLowerCase()
        .replace(/[^\p{L}\p{N} _-]/gu, "")
        .replace(/ /g, "-");
      const n = seen.get(slug) ?? 0;
      seen.set(slug, n + 1);
      if (slug) node.properties = { ...node.properties, id: n ? `${slug}-${n}` : slug };
    }
    node.children?.forEach(visit);
  };
  visit(tree);
};

const rehypePlugins: Options["rehypePlugins"] = [
  rehypeRaw,
  [rehypeSanitize, markdownSanitizeSchema],
  rehypeHeadingIds,
];

/**
 * Lessons link to each other by file name ("02_hands_on.md",
 * "../other-module/README.md"). Point those at the lesson's route.
 */
function lessonHref(href: string, moduleId: string): string {
  if (/^([a-z][a-z\d+.-]*:|#|\/\/)/i.test(href)) return href;
  const url = new URL(href, `https://lesson.invalid/workshops/${moduleId}/`);
  const match = url.pathname.match(/^\/(?:data\/)?workshops\/([^/]+)\/([^/]+\.md)$/i);
  return match ? `/workshops/${match[1]}/${match[2]}${url.hash}` : href;
}

const link = "text-dlm-bright underline decoration-dlm-bright/40 underline-offset-4 hover:decoration-dlm-bright";

/** A markdown `pre` whose code child is a mermaid block renders as a diagram. */
const isDiagramBlock = (children: ReactNode) => {
  const child = Array.isArray(children) ? children[0] : children;
  return isValidElement<{ className?: string }>(child) && child.props.className === "language-mermaid";
};

const headingTwo = "mb-4 mt-12 text-heading text-balance text-dlm-fg";
const headingThree = "mb-3 mt-8 text-lede font-semibold text-balance text-dlm-fg";
const headingFour = "mb-2 mt-6 font-semibold text-dlm-fg";

const components = (moduleId: string): Components => ({
  // The page header owns the h1: any further "# " in a lesson ranks as an h2.
  h1: ({ node: _node, ...props }) => <h2 className={headingTwo} {...props} />,
  h2: ({ node: _node, ...props }) => <h2 className={headingTwo} {...props} />,
  h3: ({ node: _node, ...props }) => <h3 className={headingThree} {...props} />,
  h4: ({ node: _node, ...props }) => <h4 className={headingFour} {...props} />,
  h5: ({ node: _node, ...props }) => <h5 className={headingFour} {...props} />,
  h6: ({ node: _node, ...props }) => <h6 className={headingFour} {...props} />,
  p: ({ node: _node, ...props }) => <p className="my-4 text-pretty" {...props} />,
  ul: ({ node: _node, ...props }) => <ul className="my-4 list-disc space-y-2 pl-5 marker:text-dlm-muted" {...props} />,
  ol: ({ node: _node, ...props }) => <ol className="my-4 list-decimal space-y-2 pl-6 marker:text-dlm-muted" {...props} />,
  li: ({ node: _node, className, ...props }) => (
    <li className={className === "task-list-item" ? "list-none" : undefined} {...props} />
  ),
  strong: ({ node: _node, ...props }) => <strong className="font-semibold text-dlm-fg" {...props} />,
  blockquote: ({ node: _node, ...props }) => (
    <blockquote className="my-6 border-l-2 border-dlm-hairline2 pl-5 text-dlm-muted" {...props} />
  ),
  hr: () => <hr className="my-10 border-dlm-hairline" />,
  a: ({ node: _node, href, children, ...props }) => {
    if (!href) return <a {...props}>{children}</a>;
    const to = lessonHref(href, moduleId);
    // Anchors and files (not routes) stay plain links.
    return to.startsWith("#") || (to === href && !/^(\/|[a-z]+:)/i.test(to)) || to.startsWith("/data/") ? (
      <a href={to} className={link} {...props}>
        {children}
      </a>
    ) : (
      <SmartLink to={to} className={link} {...props}>
        {children}
      </SmartLink>
    );
  },
  img: ({ node: _node, alt, ...props }) => (
    <img alt={alt ?? ""} loading="lazy" className="my-6 h-auto max-w-full rounded-frame" {...props} />
  ),
  table: ({ node: _node, ...props }) => (
    <div className="my-6 overflow-x-auto" tabIndex={0} role="region" aria-label="Table">
      <table className="w-full border-collapse border-b border-dlm-hairline text-left text-small" {...props} />
    </div>
  ),
  th: ({ node: _node, ...props }) => (
    <th className="min-w-28 border-b border-dlm-hairline2 py-2 pr-4 align-bottom font-semibold text-dlm-fg" {...props} />
  ),
  td: ({ node: _node, ...props }) => <td className="border-t border-dlm-hairline py-2.5 pr-4 align-top" {...props} />,
  details: ({ node: _node, ...props }) => (
    <details className="my-5 border-y border-dlm-hairline py-1 [&[open]]:pb-4" {...props} />
  ),
  summary: ({ node: _node, ...props }) => (
    <summary className="min-h-11 cursor-pointer py-2.5 font-medium text-dlm-fg" {...props} />
  ),
  pre: ({ children, node: _node, ...props }) =>
    isDiagramBlock(children) ? (
      <div className="my-6">{children}</div>
    ) : (
      <pre
        className="my-6 overflow-x-auto rounded-frame border border-dlm-hairline bg-dlm-sunken p-4 font-mono text-[0.8125rem] leading-6 text-dlm-fg [&>code]:border-0 [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-[length:inherit] [&>code]:[overflow-wrap:normal]"
        tabIndex={0}
        {...props}
      >
        {children}
      </pre>
    ),
  code: ({ className, children, node: _node, ...props }) =>
    className === "language-mermaid" ? (
      <Diagram source={String(children).replace(/\n$/, "")} />
    ) : (
      <code
        className={`rounded border border-dlm-hairline bg-dlm-sunken px-1 py-0.5 font-mono text-[0.875em] text-dlm-fg [overflow-wrap:anywhere] ${className ?? ""}`}
        {...props}
      >
        {children}
      </code>
    ),
});

export const LessonMarkdown = ({ source, moduleId }: { source: string; moduleId: string }) => (
  <div className="break-words text-read [&>*:first-child]:mt-0 [&>hr:first-child]:hidden">
    <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={rehypePlugins} components={components(moduleId)}>
      {source}
    </ReactMarkdown>
  </div>
);
