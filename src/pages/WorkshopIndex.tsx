import { Check } from "lucide-react";
import {
  ButtonLink,
  CtaBand,
  FactList,
  FactRow,
  Heading,
  PageIntro,
  Section,
  SiteLayout,
  SmartLink,
  TextLink,
} from "@/components/site";
import { MODULE_ORDER, PHASES, WORKSHOP_META, modulePath } from "@/data/workshop-meta";
import { useOGMeta } from "@/hooks/useOGMeta";
import { useWorkshopProgress } from "@/hooks/useWorkshopProgress";
import { PAGE_OG_CONFIGS } from "@/lib/og-meta";
import { cn } from "@/lib/utils";

/** Each module's lesson list, as written by the pre-build script. */
const manifests = import.meta.glob<{ slug: string }[]>("../../public/data/workshops/*/manifest.json", {
  eager: true,
  import: "pages",
});

/** Lessons per module id. A module's README is its overview, not a lesson. */
const LESSONS: Record<string, number> = Object.fromEntries(
  Object.entries(manifests).map(([file, pages]) => [
    file.split("/").slice(-2)[0],
    pages.filter((page) => page.slug.toLowerCase() !== "readme.md").length,
  ]),
);

const TOTAL_LESSONS = MODULE_ORDER.reduce((sum, id) => sum + (LESSONS[id] ?? 0), 0);
const hoursFor = (ids: string[]) => ids.reduce((sum, id) => sum + WORKSHOP_META[id].hours, 0);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** The hardest level among a phase's modules. */
const levelFor = (ids: string[]) =>
  (["advanced", "intermediate", "beginner"] as const).find((level) =>
    ids.some((id) => WORKSHOP_META[id].difficulty === level),
  );

const WorkshopIndex = () => {
  useOGMeta(PAGE_OG_CONFIGS.workshops);
  const { isCompleted, toggleComplete, reset, completedWorkshops } = useWorkshopProgress();
  const done = MODULE_ORDER.filter((id) => completedWorkshops.includes(id)).length;

  return (
    <SiteLayout>
      <PageIntro
        eyebrow="Free self-study"
        title="Learn it yourself, free"
        lede="Written lessons you work through at your own pace, from setting up an editor to running AI agents. There is no account to create and nothing to pay."
        aside={
          <FactList>
            <FactRow label="Phases">{PHASES.length}</FactRow>
            <FactRow label="Modules">{MODULE_ORDER.length}</FactRow>
            <FactRow label="Lessons">{TOTAL_LESSONS}</FactRow>
            <FactRow label="Time">About {hoursFor(MODULE_ORDER)} hours in all. Take any module on its own.</FactRow>
            <FactRow label="Price">Free</FactRow>
          </FactList>
        }
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          <ButtonLink to={modulePath(MODULE_ORDER[0])} variant="secondary">
            Start the first module
          </ButtonLink>
          <TextLink to="/programmes" className="self-start sm:self-auto">
            Or train with us in person
          </TextLink>
        </div>
      </PageIntro>

      <Section
        aria-labelledby="pathway"
        side={
          <>
            <Heading id="pathway">The pathway</Heading>
            <p className="mt-4 text-pretty text-small text-dlm-muted">
              Mark a module done as you finish it. The marks are kept in this browser only.
            </p>
            {done > 0 && (
              <div className="mt-4">
                <p className="font-mono text-small tabular-nums text-dlm-fg" role="status">
                  {done} of {MODULE_ORDER.length} modules done
                </p>
                <button
                  type="button"
                  onClick={reset}
                  className="min-h-11 text-small text-dlm-bright underline-offset-4 hover:underline"
                >
                  Clear all marks
                </button>
              </div>
            )}
            <nav aria-label="Phases" className="mt-6 hidden lg:block">
              <ol>
                {PHASES.map((phase, i) => (
                  <li key={phase.id}>
                    <a
                      href={`#${phase.id}`}
                      className="flex min-h-9 items-center gap-4 text-small text-dlm-body hover:text-dlm-bright"
                    >
                      <span className="w-6 font-mono tabular-nums text-dlm-muted">{i + 1}</span>
                      {phase.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </>
        }
      >
        <ol className="space-y-14">
          {PHASES.map((phase, i) => (
            <li key={phase.id} id={phase.id}>
              <p className="font-mono text-meta uppercase text-dlm-muted">
                Phase {i + 1} · {levelFor(phase.modules)} · {plural(hoursFor(phase.modules), "hour")}
              </p>
              <Heading level={3} className="mt-3">
                {phase.title}
              </Heading>
              <p className="mt-2 max-w-measure text-pretty">{phase.summary}</p>
              <ul className="mt-5 border-b border-dlm-hairline">
                {phase.modules.map((id) => {
                  const meta = WORKSHOP_META[id];
                  const complete = isCompleted(id);
                  return (
                    <li key={id} className="flex items-start gap-3 border-t border-dlm-hairline">
                      <SmartLink
                        to={modulePath(id)}
                        className="group grid min-w-0 flex-1 gap-x-8 gap-y-1 py-4 md:grid-cols-[minmax(0,1fr)_9rem]"
                      >
                        <span>
                          <span className="block font-medium text-dlm-fg group-hover:text-dlm-bright">
                            {meta.title}
                          </span>
                          <span className="mt-1 block text-pretty text-small text-dlm-body">{meta.description}</span>
                        </span>
                        <span className="font-mono text-[0.8125rem] leading-6 tabular-nums text-dlm-muted md:text-right">
                          {plural(LESSONS[id] ?? 0, "lesson")} · {meta.hours} h
                        </span>
                      </SmartLink>
                      <button
                        type="button"
                        aria-pressed={complete}
                        aria-label={`${meta.title}: done`}
                        title={complete ? "Done. Select to clear" : "Mark as done"}
                        onClick={() => toggleComplete(id)}
                        className="mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-control"
                      >
                        <span
                          className={cn(
                            "flex h-6 w-6 items-center justify-center rounded border",
                            complete ? "border-dlm-action bg-dlm-action text-dlm-ink" : "border-dlm-hairline2",
                          )}
                        >
                          {complete && <Check className="h-4 w-4" aria-hidden="true" />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {phase.related && (
                <TextLink to={phase.related.to} className="mt-2">
                  {phase.related.label}
                </TextLink>
              )}
            </li>
          ))}
        </ol>
      </Section>

      <CtaBand title="Want to work on your own problem instead?" to="/contact?type=residential">
        On a residential programme your team works on something you bring, at the house in the Lake District, led by
        Dr John O'Hare. Send a few lines and we will arrange a call to scope it.
      </CtaBand>
    </SiteLayout>
  );
};

export default WorkshopIndex;
