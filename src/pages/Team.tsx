import { useEffect, useState } from "react";
import {
  ButtonLink,
  Container,
  CtaBand,
  Heading,
  Lede,
  PageIntro,
  Photo,
  RuledList,
  Section,
  SiteLayout,
  TextLink,
} from "@/components/site";
import { TeamMember } from "@/components/TeamMember";
import { FOUNDER, type Credential } from "@/data/founder";
import { useOGMeta } from "@/hooks/useOGMeta";
import { parseTeamMarkdown } from "@/lib/markdown";
import { PAGE_OG_CONFIGS } from "@/lib/og-meta";

interface TeamMemberData {
  id: string;
  imageSrc: string;
  headline: string;
  fullDetails: string;
}

const FOUNDER_ID = "04";

/** Manifest entries that are not people: the software agent has its own note
 *  below, and 44 describes premises rather than a person. */
const NOT_PEOPLE = new Set(["01", "44"]);

/** This bio's headline carries an officer title. Specialists join per project,
 *  so the list shows what he does, in the words of the bio itself. */
const ROLE_FROM_BIO: Record<string, string> = {
  "03": "Creative director and producer",
};

/** Editorial grouping by what each bio describes. Anyone added to the manifest
 *  and not placed here still appears, under "More specialists". */
const DISCIPLINES = [
  { title: "AI, software and security", ids: ["08", "37", "16", "07", "05", "40"] },
  {
    title: "Immersive and real-time",
    ids: ["02", "27", "43", "11", "13", "17", "12", "15", "26", "10", "18", "20", "21", "22"],
  },
  { title: "Film, sound and performance", ids: ["29", "03", "14", "19", "24", "25", "28", "42"] },
  { title: "Engineering and physical systems", ids: ["36", "30", "06", "34", "38", "35", "39"] },
  { title: "Delivery and partnerships", ids: ["33", "41", "09", "23", "31", "32"] },
];

/** A bio headline is one string, "Name - Role"; split it at the first dash or comma. */
function splitHeadline(headline: string): { name: string; role: string } {
  const [separator] = headline.match(/\s+[—–-]\s+|,\s+/) ?? [];
  if (!separator) return { name: headline.trim(), role: "" };
  const at = headline.indexOf(separator);
  return {
    name: headline.slice(0, at).trim(),
    role: headline.slice(at + separator.length).trim().replace(/\.$/, ""),
  };
}

const toParagraphs = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

async function fetchMember(id: string): Promise<TeamMemberData | null> {
  try {
    const response = await fetch(`/data/team/${id}.md`);
    if (!response.ok) return null;
    const { headline, fullDetails } = parseTeamMarkdown(await response.text());
    return headline ? { id, imageSrc: `/images/team/${id}.webp`, headline, fullDetails } : null;
  } catch {
    return null;
  }
}

async function fetchTeam(): Promise<TeamMemberData[]> {
  const response = await fetch("/data/team/manifest.json");
  if (!response.ok) throw new Error(`Team manifest: HTTP ${response.status}`);
  const { members = [] } = (await response.json()) as { members?: string[] };
  const loaded = await Promise.all(members.map(fetchMember));
  return loaded.filter((m): m is TeamMemberData => m !== null);
}

function groupByDiscipline(members: TeamMemberData[]) {
  const people = members.filter((m) => m.id !== FOUNDER_ID && !NOT_PEOPLE.has(m.id));
  const placed = new Set(DISCIPLINES.flatMap((d) => d.ids));
  return [
    ...DISCIPLINES.map(({ title, ids }) => ({
      title,
      people: ids.flatMap((id) => people.find((m) => m.id === id) ?? []),
    })),
    { title: "More specialists", people: people.filter((m) => !placed.has(m.id)) },
  ].filter((group) => group.people.length > 0);
}

const Credentials = ({ title, items }: { title: string; items: readonly Credential[] }) => (
  <div>
    <h3 className="mb-4 text-small font-medium text-dlm-muted">{title}</h3>
    <RuledList>
      {items.map((c) => (
        <li key={c.title} className="border-t border-dlm-hairline py-4">
          {c.when !== "Current" && (
            <span className="block font-mono text-[0.8125rem] leading-6 text-dlm-muted">{c.when}</span>
          )}
          <span className="block text-pretty text-dlm-fg">{c.title}</span>
          {c.detail && <span className="block text-pretty text-small">{c.detail}</span>}
        </li>
      ))}
    </RuledList>
  </div>
);

const Team = ({ initialMembers = [] }: { initialMembers?: TeamMemberData[] }) => {
  useOGMeta(PAGE_OG_CONFIGS.team);

  const [members, setMembers] = useState<TeamMemberData[]>(initialMembers);
  const [loading, setLoading] = useState(initialMembers.length === 0);

  useEffect(() => {
    let current = true;
    fetchTeam()
      .then((loaded) => {
        // An empty result means every bio failed: keep what is on screen.
        if (current && loaded.length > 0) setMembers(loaded);
      })
      .catch(() => {
        // Same here; with nothing on screen the page says so below.
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, []);

  const founderBio = toParagraphs(members.find((m) => m.id === FOUNDER_ID)?.fullDetails ?? "");
  const groups = groupByDiscipline(members);

  return (
    <SiteLayout>
      <PageIntro
        eyebrow="Team"
        title={
          <>
            <span className="lg:block">Dr John O'Hare leads.</span>{" "}
            <span className="lg:block">Specialists join for your problem.</span>
          </>
        }
        lede="You work with the founder. When a project needs computer vision, network security or spatial audio, someone who does that work joins it."
        aside={
          <Photo
            {...FOUNDER.portrait}
            priority
            crop="aspect-square"
            caption={`${FOUNDER.name}, Founder`}
            className="max-w-[20rem] lg:ml-auto lg:max-w-[26rem]"
          />
        }
      >
        <ButtonLink to="/contact">Request a call</ButtonLink>
      </PageIntro>

      <Section
        id="john-ohare"
        aria-labelledby="founder"
        side={
          <>
            <Heading id="founder">{FOUNDER.name}</Heading>
            <p className="mt-3 text-dlm-muted">{FOUNDER.role}</p>
            <div className="mt-5 flex flex-col items-start">
              <TextLink to={FOUNDER.visionflowUrl}>VisionFlow on GitHub</TextLink>
              <TextLink to={FOUNDER.paperUrl}>Read the 2022 paper</TextLink>
              <TextLink to="/agent-security">How agent security works</TextLink>
            </div>
          </>
        }
      >
        {/* Hold the space while the bio loads, so the lists below do not jump. */}
        <div className={loading ? "min-h-[28rem]" : undefined}>
          {founderBio.map((paragraph, i) =>
            i === 0 ? (
              <Lede key={paragraph}>{paragraph}</Lede>
            ) : (
              <p key={paragraph} className="mt-5 max-w-measure text-pretty text-read">
                {paragraph}
              </p>
            ),
          )}
        </div>
        <div className="mt-stack grid gap-x-12 gap-y-10 md:grid-cols-2">
          <Credentials title={`Current roles, ${FOUNDER.asOf}`} items={FOUNDER.roles} />
          <Credentials title="Background" items={FOUNDER.background} />
        </div>
        <p className="mt-4 text-small text-dlm-muted">These roles are his own.</p>
      </Section>

      <section aria-labelledby="specialists" className="border-t border-dlm-hairline bg-dlm-sunken">
        <Container className="py-section">
          <div className="grid gap-y-5 lg:grid-cols-12 lg:items-end lg:gap-x-12">
            <Heading id="specialists" className="lg:col-span-7">
              Specialists who join per project
            </Heading>
            <p className="max-w-measure text-pretty lg:col-span-5">
              You do not need to choose. Tell us the problem and we will suggest who should join. Open a name to read
              the bio.
            </p>
          </div>

          {loading && (
            <p role="status" className="mt-stack min-h-screen text-dlm-muted">
              Loading the team
            </p>
          )}
          {!loading && groups.length === 0 && (
            <p className="mt-stack max-w-measure">
              The bios did not load. Refresh the page to try again, or ask us who would join your project.
            </p>
          )}

          <div className="mt-stack space-y-stack">
            {groups.map((group) => (
              <div key={group.title} className="grid gap-y-5 lg:grid-cols-12 lg:gap-x-12">
                <Heading
                  level={3}
                  className="lg:sticky lg:top-[calc(var(--dlm-header-h)+2.5rem)] lg:col-span-3 lg:self-start lg:pt-4"
                >
                  {group.title}
                </Heading>
                <ul className="grid border-b border-dlm-hairline md:grid-cols-2 md:gap-x-8 lg:col-span-9 lg:gap-x-12">
                  {group.people.map((m) => {
                    const { name, role } = splitHeadline(m.headline);
                    return (
                      <TeamMember
                        key={m.id}
                        id={m.id}
                        name={name}
                        role={ROLE_FROM_BIO[m.id] ?? role}
                        imageSrc={m.imageSrc}
                        bio={toParagraphs(m.fullDetails)}
                      />
                    );
                  })}
                </ul>
              </div>
            ))}

            <div id="team-01" className="grid gap-y-3 lg:grid-cols-12 lg:gap-x-12">
              <Heading level={3} className="lg:col-span-3">
                And one software agent
              </Heading>
              <p className="max-w-measure text-pretty lg:col-span-9">
                Jarvis is an experimental AI agent, developed in partnership with the Agentic Alliance, that supports
                how dreamlab runs. It is software, not a person, and it has no vote in company decisions.
              </p>
            </div>
          </div>
        </Container>
      </section>

      <CtaBand title={"Tell us the problem. We\u00a0will suggest the people."}>
        Send a few lines about what your team is trying to do. We will arrange a call to scope it, and say who should
        join and why.
      </CtaBand>
    </SiteLayout>
  );
};

export default Team;
