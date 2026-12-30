import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { ArrowLeft, ArrowRight, ChevronDown } from "lucide-react";
import {
  Button,
  Container,
  CtaBand,
  Heading,
  SiteLayout,
  SmartLink,
  TextLink,
} from "@/components/site";
import { LessonMarkdown } from "@/components/workshop/LessonMarkdown";
import { MODULE_ORDER, PHASES, WORKSHOP_META, modulePath } from "@/data/workshop-meta";
import { useOGMeta } from "@/hooks/useOGMeta";
import { useWorkshopProgress } from "@/hooks/useWorkshopProgress";
import { fetchMarkdown, getDataPath } from "@/lib/markdown";
import { getWorkshopOGConfig } from "@/lib/og-meta";
import { cn } from "@/lib/utils";

interface Lesson {
  slug: string; // e.g. 00_introduction.md
  title: string;
  /** Set by the generator only when `title` collides with another page. */
  pageTitle?: string;
}

interface WorkshopManifest {
  title: string;
  pages: Lesson[];
  description?: string;
}

/** A lesson's opening "# Heading" becomes the page's h1. */
const LEADING_H1 = /^\s*#[ \t]+(.+?)[ \t]*(?:\r?\n|$)/;

const lessonPath = (moduleId: string, slug: string) => `/workshops/${moduleId}/${slug}`;

const isOverview = (page: Lesson) => page.slug.toLowerCase() === "readme.md";

const Contents = ({ moduleId, pages, current }: { moduleId: string; pages: Lesson[]; current: string }) => (
  <ol className="border-b border-dlm-hairline">
    {pages.map((page) => (
      <li key={page.slug} className="border-t border-dlm-hairline">
        <SmartLink
          to={lessonPath(moduleId, page.slug)}
          aria-current={page.slug === current ? "page" : undefined}
          className={cn(
            "block min-h-11 border-l-2 py-2.5 pl-3 text-small",
            page.slug === current
              ? "border-dlm-action font-medium text-dlm-fg"
              : "border-transparent text-dlm-body hover:text-dlm-bright",
          )}
        >
          {isOverview(page) ? "Overview" : page.title}
        </SmartLink>
      </li>
    ))}
  </ol>
);

/** One side of the previous/next pair under a lesson. */
const Step = ({ to, label, title, next }: { to: string; label: string; title: string; next?: boolean }) => (
  <SmartLink
    to={to}
    className={cn(
      "group flex min-h-16 flex-col justify-center gap-1 border-t border-dlm-hairline py-4",
      next && "sm:items-end sm:text-right",
    )}
  >
    <span className="flex items-center gap-2 text-small text-dlm-muted">
      {!next && <ArrowLeft className="h-4 w-4" aria-hidden="true" />}
      {label}
      {next && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
    </span>
    <span className="text-balance font-medium text-dlm-fg group-hover:text-dlm-bright">{title}</span>
  </SmartLink>
);

const WorkshopPage = ({
  initialManifest = null,
  initialContent = "",
}: {
  initialManifest?: WorkshopManifest | null;
  initialContent?: string;
}) => {
  const { workshopId = "", pageSlug } = useParams<{ workshopId: string; pageSlug?: string }>();
  const navigate = useNavigate();
  const { isCompleted, toggleComplete } = useWorkshopProgress();

  // Both loads are keyed by what they belong to, so a route change never shows
  // the previous module's or lesson's data under the new address.
  const [loaded, setLoaded] = useState<{ id: string; manifest: WorkshopManifest | null } | null>(
    initialManifest ? { id: workshopId, manifest: initialManifest } : null,
  );
  const manifest = loaded?.id === workshopId ? loaded.manifest : null;
  const failed = loaded?.id === workshopId && !loaded.manifest;

  const slug = pageSlug ?? manifest?.pages[0]?.slug ?? "";
  const key = `${workshopId}/${slug}`;
  const [body, setBody] = useState<{ key: string; text: string } | null>(
    initialContent ? { key, text: initialContent } : null,
  );
  const content = body?.key === key ? body.text : null;

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch(getDataPath(`/data/workshops/${workshopId}/manifest.json`));
        if (!response.ok) throw new Error(`No manifest for ${workshopId}: ${response.status}`);
        const data: WorkshopManifest = await response.json();
        if (!Array.isArray(data.pages) || data.pages.length === 0) throw new Error("Manifest has no pages");
        if (!cancelled) setLoaded({ id: workshopId, manifest: data });
      } catch (error) {
        console.error("Error loading workshop manifest:", error);
        if (!cancelled) setLoaded({ id: workshopId, manifest: null });
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [workshopId]);

  // A module address without a lesson goes to the first one.
  useEffect(() => {
    if (!pageSlug && manifest) navigate(lessonPath(workshopId, manifest.pages[0].slug), { replace: true });
  }, [pageSlug, manifest, workshopId, navigate]);

  const index = manifest?.pages.findIndex((page) => page.slug === slug) ?? -1;
  const lesson = manifest?.pages[index];

  useEffect(() => {
    if (!lesson) return;
    let cancelled = false;
    fetchMarkdown(`/data/workshops/${workshopId}/${lesson.slug}`).then((text) => {
      if (!cancelled) setBody({ key: `${workshopId}/${lesson.slug}`, text });
    });
    return () => {
      cancelled = true;
    };
  }, [workshopId, lesson]);

  const meta = WORKSHOP_META[workshopId];
  const moduleTitle = meta?.title ?? manifest?.title ?? "Module";

  useOGMeta(
    getWorkshopOGConfig(
      workshopId,
      // pageTitle is set by the generator only where a heading collides.
      lesson?.pageTitle || lesson?.title || manifest?.title || "Workshop",
      manifest?.description || `${lesson?.title || manifest?.title || "Self-guided learning"} — free dreamlab AI curriculum.`,
      slug,
    ),
  );

  if (failed || (manifest && !lesson)) {
    return (
      <SiteLayout>
        <Container className="py-section">
          <Heading level={1}>We could not find that lesson</Heading>
          <p className="mt-4 max-w-measure">
            It may have moved, or it did not load. Try again, or choose a module from the list.
          </p>
          <TextLink to="/workshops" className="mt-4">
            All modules
          </TextLink>
        </Container>
      </SiteLayout>
    );
  }

  if (!manifest || !lesson) {
    return (
      <SiteLayout>
        <Container className="py-section">
          <p role="status">Loading the lesson…</p>
        </Container>
      </SiteLayout>
    );
  }

  const { pages } = manifest;
  const heading = content?.match(LEADING_H1);
  const title = heading ? heading[1].replace(/[*`]/g, "") : lesson.title;
  const source = heading ? content!.slice(heading[0].length) : content;

  const phaseIndex = PHASES.findIndex((phase) => phase.modules.includes(workshopId));
  const moduleIndex = MODULE_ORDER.indexOf(workshopId);
  const nextModule = moduleIndex >= 0 ? MODULE_ORDER[moduleIndex + 1] : undefined;
  const previous = pages[index - 1];
  const next = pages[index + 1];
  // The overview is not counted, so the numbers agree with the module list.
  const lessons = pages.filter((page) => !isOverview(page));
  const position = isOverview(lesson) ? "Overview" : `Lesson ${lessons.indexOf(lesson) + 1} of ${lessons.length}`;
  const complete = isCompleted(workshopId);

  return (
    <SiteLayout>
      <Container className="pb-section pt-8 lg:pt-12">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-x-3 text-small text-dlm-muted">
            <li>
              <SmartLink to="/workshops" className="!inline-flex min-h-11 items-center hover:text-dlm-bright">
                Free self-study
              </SmartLink>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <SmartLink
                to={lessonPath(workshopId, pages[0].slug)}
                className="!inline-flex min-h-11 items-center hover:text-dlm-bright"
              >
                {moduleTitle}
              </SmartLink>
            </li>
          </ol>
        </nav>

        <div className="mt-4 grid gap-y-8 lg:grid-cols-12 lg:gap-x-12">
          {/* Phones and tablets: the contents fold away above the lesson. */}
          <details key={slug} className="group border-y border-dlm-hairline lg:hidden">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 text-small font-medium text-dlm-fg [&::-webkit-details-marker]:hidden">
              <span>
                Lessons in this module <span className="font-mono text-dlm-muted">({lessons.length})</span>
              </span>
              <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <nav aria-label="Lessons in this module" className="pb-3">
              <Contents moduleId={workshopId} pages={pages} current={slug} />
            </nav>
          </details>

          <aside className="hidden lg:col-span-4 lg:block xl:col-span-3">
            <div className="sticky top-[calc(var(--dlm-header-h)+1.5rem)] max-h-[calc(100vh-var(--dlm-header-h)-3rem)] overflow-y-auto pr-2">
              <p className="mb-3 font-mono text-meta uppercase text-dlm-muted">In this module</p>
              <nav aria-label="Lessons in this module">
                <Contents moduleId={workshopId} pages={pages} current={slug} />
              </nav>
            </div>
          </aside>

          <article className="min-w-0 max-w-measure lg:col-span-8 xl:col-start-5">
            <header className="mb-8 border-b border-dlm-hairline pb-6">
              <p className="font-mono text-meta uppercase text-dlm-muted">
                {phaseIndex >= 0 && `Phase ${phaseIndex + 1} of ${PHASES.length} · `}
                {position}
              </p>
              <Heading level={1} size={2} className="mt-3">
                {title}
              </Heading>
              {meta && (
                <p className="mt-3 text-small text-dlm-muted">
                  Free self-study · {meta.difficulty} · about {meta.hours} hours for the module
                </p>
              )}
            </header>

            {source === null ? (
              <p role="status">Loading the lesson…</p>
            ) : content ? (
              <LessonMarkdown source={source} moduleId={workshopId} />
            ) : (
              <p role="alert">This lesson did not load. Check your connection and reload the page.</p>
            )}

            <div className="mt-12">
              {!next && meta && (
                <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
                  <Button variant="secondary" aria-pressed={complete} onClick={() => toggleComplete(workshopId)}>
                    {complete ? "Module marked done" : "Mark module done"}
                  </Button>
                  <p className="text-small text-dlm-muted">Kept in this browser only.</p>
                </div>
              )}
              <nav aria-label="Previous and next" className="grid border-b border-dlm-hairline sm:grid-cols-2 sm:gap-x-8">
                {previous ? (
                  <Step to={lessonPath(workshopId, previous.slug)} label="Previous lesson" title={previous.title} />
                ) : (
                  <Step to="/workshops" label="Back" title="All modules" />
                )}
                {next ? (
                  <Step next to={lessonPath(workshopId, next.slug)} label="Next lesson" title={next.title} />
                ) : nextModule ? (
                  <Step next to={modulePath(nextModule)} label="Next module" title={WORKSHOP_META[nextModule].title} />
                ) : (
                  <Step next to="/workshops" label="You have reached the end" title="All modules" />
                )}
              </nav>
            </div>
          </article>
        </div>
      </Container>

      <CtaBand title="Want help applying this to your own work?" to="/contact?type=residential">
        On a residential programme your team works on a problem you bring, at the house in the Lake District. Send a few
        lines and we will arrange a call to scope it.
      </CtaBand>
    </SiteLayout>
  );
};

export default WorkshopPage;
