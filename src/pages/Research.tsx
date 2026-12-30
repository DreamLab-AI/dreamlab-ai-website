import {
  Container,
  CtaBand,
  Eyebrow,
  FactList,
  FactRow,
  Heading,
  Lede,
  Photo,
  RuledList,
  RuledRow,
  Section,
  SiteLayout,
  TextLink,
} from "@/components/site";
import { LabClip, type LabClipProps } from "@/components/research/LabClip";
import { FOUNDER } from "@/data/founder";
import { useOGMeta } from "@/hooks/useOGMeta";
import { PAGE_OG_CONFIGS } from "@/lib/og-meta";

const SMALL_POSTER = { width: 640, height: 360 };
const MEDIUM_POSTER = { width: 960, height: 540 };
const LARGE_POSTER = { width: 1280, height: 720 };

/** Each caption says only what the footage shows. */
const CLIPS: LabClipProps[] = [
  {
    file: "robot-arm",
    title: "Robot arm",
    duration: "2:09",
    poster: LARGE_POSTER,
    children: "A life-size projected arm, moved joint by joint with two tracked controllers.",
  },
  {
    file: "hand-interact",
    title: "Hand tracking",
    duration: "0:30",
    poster: LARGE_POSTER,
    children: "Markers on the back of each hand, and a scene that responds to where the hands go.",
  },
  {
    file: "box-interact",
    title: "Handling objects",
    duration: "2:18",
    poster: LARGE_POSTER,
    children: "Virtual boxes picked up, carried and placed with two tracked controllers.",
  },
  {
    file: "bigdata-viz",
    title: "Data at room scale",
    duration: "5:20",
    poster: MEDIUM_POSTER,
    children: "A network of linked data, turned and picked through with a handheld controller.",
  },
  {
    file: "unity-vr",
    title: "City model",
    duration: "1:50",
    poster: MEDIUM_POSTER,
    children: "A flight through a city model, from street level to an aerial view.",
  },
  {
    file: "motorway-sim",
    title: "Beside a motorway",
    duration: "0:32",
    poster: MEDIUM_POSTER,
    children: "A group stands at a projected roadside while traffic passes.",
  },
  {
    file: "fisheye-test",
    title: "Life-size motorbike",
    duration: "0:46",
    poster: MEDIUM_POSTER,
    children: "Into the lab from behind the screens, then round a projected motorbike. Fisheye lens.",
  },
  {
    file: "pit-room",
    title: "Room with a drop",
    duration: "0:38",
    poster: SMALL_POSTER,
    children: "A furnished room that opens on to a deep pit, with ledges to walk along.",
  },
];

const REPOSITORIES = [
  {
    title: "VisionFlow",
    licence: "Public source",
    to: FOUNDER.visionflowUrl,
    text: "The agent stack. Agents hold cryptographic identities. By design, people review and sign changes to shared knowledge; some development paths do not yet enforce that.",
  },
  {
    title: "solid-pod-rs",
    licence: "AGPL-3.0",
    to: "https://github.com/DreamLab-AI/solid-pod-rs",
    text: "Personal data stores in Rust, built to the Solid specification, with access control for people and agents.",
  },
  {
    title: "nostr-rust-forum",
    licence: "AGPL-3.0",
    to: "https://github.com/DreamLab-AI/nostr-rust-forum",
    text: "The forum software behind our own community, with access rules enforced on the server.",
  },
];

const Research = () => {
  useOGMeta(PAGE_OG_CONFIGS.research);

  return (
    <SiteLayout>
      <Container className="pb-section pt-[clamp(2.5rem,1.5rem+3vw,4rem)]">
        <Eyebrow className="mb-5">Research</Eyebrow>
        <div className="grid gap-y-6 lg:grid-cols-12 lg:items-end lg:gap-x-12">
          <Heading level={1} className="lg:col-span-7">
            Fifteen years in the lab, on the record
          </Heading>
          <Lede className="lg:col-span-5">
            {FOUNDER.name}, who founded dreamlab, was Technical Director of Octave, the University of Salford's
            mixed-reality lab, from 2007 to 2022. This is what that work looked like, and what he builds now.
          </Lede>
        </div>
        <Photo
          src="/images/showcase/showcase-0.webp"
          width={1920}
          height={1085}
          alt="Five people on the left of a dark room, one leaning in, with coloured lines and blocks projected across the walls and floor around them"
          priority
          sizes="(min-width: 1440px) 78rem, 92vw"
          // The file has a pale strip along its bottom edge: cropped off at every width.
          crop="aspect-[4/3] object-[0%_0%] max-sm:[clip-path:inset(0_0_2%_0_round_4px)] sm:aspect-[2/1]"
          caption="Inside Octave: a network of data projected across the walls and floor."
          className="mt-10 lg:mt-14"
        />
      </Container>

      <Section
        aria-labelledby="octave"
        side={
          <>
            <Heading id="octave">A room you share with the problem</Heading>
            <p className="mt-4 max-w-measure text-pretty">
              In Octave, people stood inside the same scene together, without losing sight of one another.
            </p>
          </>
        }
      >
        <FactList>
          <FactRow label="Where">University of Salford</FactRow>
          <FactRow label="John's role">Technical Director, 2007 to 2022</FactRow>
          <FactRow label="Picture">
            Stereo projection on the walls and floor, with separate viewpoints for people in the room
          </FactRow>
          <FactRow label="Sound">Wave field synthesis, from the loudspeakers above the screens</FactRow>
          <FactRow label="Grants">Over £8M in research grants managed by John</FactRow>
          <FactRow label="His PhD">Telepresence, University of Salford, 2019</FactRow>
        </FactList>
        <div className="mt-stack grid gap-x-6 gap-y-8 sm:grid-cols-2">
          <Photo
            src="/images/showcase/showcase-7.webp"
            width={1792}
            height={1066}
            alt="A person in a clinical tunic gives chest compressions to a manikin in a projected street while three colleagues watch"
            sizes="(min-width: 1024px) 26rem, (min-width: 640px) 46vw, 92vw"
            crop="aspect-[3/2]"
            caption="Life-support practice on a manikin, in a projected street."
          />
          <Photo
            src="/images/showcase/showcase-3.webp"
            width={1920}
            height={938}
            alt="Two people standing on projected aerial imagery of a wooded site, with trees and buildings on the walls around them"
            sizes="(min-width: 1024px) 26rem, (min-width: 640px) 46vw, 92vw"
            crop="aspect-[3/2]"
            caption="An outdoor site brought indoors, with aerial imagery underfoot."
          />
        </div>
      </Section>

      <section aria-labelledby="nuclear" className="border-y border-dlm-hairline bg-dlm-sunken">
        <Container className="grid gap-y-stack py-section lg:grid-cols-12 lg:gap-x-12">
          <div className="lg:col-span-4">
            <Heading id="nuclear">Planning nuclear decommissioning</Heading>
            <p className="mt-5 max-w-measure text-pretty">
              Decommissioning needs specialists from different fields to agree on one plan. Octave put them in the same
              model of a facility, at full scale, so they could walk round it and talk the task through.
            </p>
          </div>
          <LabClip
            file="nuclear-robot"
            title="Nuclear decommissioning scene"
            duration="3:05"
            poster={SMALL_POSTER}
            bare
            className="lg:col-span-8"
          >
            A projected facility with a wheeled robot, a pool and a gantry.
          </LabClip>
        </Container>
      </section>

      <section aria-labelledby="footage">
        <Container className="py-section">
          <div className="grid gap-y-4 lg:grid-cols-12 lg:items-end lg:gap-x-12">
            <Heading id="footage" className="lg:col-span-7">
              More from the lab
            </Heading>
            <p className="max-w-measure text-pretty lg:col-span-5">
              Working footage, filmed by hand inside Octave. The clips are silent.
            </p>
          </div>
          <div className="mt-stack grid gap-x-6 gap-y-6 sm:grid-cols-2 sm:gap-y-10 lg:grid-cols-3 lg:gap-y-12">
            {CLIPS.map((clip) => (
              <LabClip key={clip.file} {...clip} className="sm:first:max-lg:col-span-2" />
            ))}
          </div>
        </Container>
      </section>

      <Section aria-labelledby="book" side={<Heading id="book">The book</Heading>}>
        <Heading level={3}>Convergence and Disruption in Digital Society</Heading>
        <p className="mt-4 max-w-measure text-pretty text-read">
          Money, secure communication, digital objects and generative AI in spatial mixed reality. John is a co-author.
          It is free to read.
        </p>
        <FactList className="mt-8">
          <FactRow label="First version">July 2022</FactRow>
          <FactRow label="Last revised">December 2023</FactRow>
          <FactRow label="Reference">arXiv:2207.09460</FactRow>
        </FactList>
        <TextLink to={FOUNDER.paperUrl} className="mt-4">
          Read it on arXiv
        </TextLink>
      </Section>

      <Section
        aria-labelledby="open-source"
        side={
          <>
            <Heading id="open-source">The work now is public code</Heading>
            <p className="mt-4 max-w-measure text-pretty">
              The question has moved from people sharing a room to people and AI agents sharing work. The source of
              all three projects is public, so you can check it. The last two are open source.
            </p>
            <TextLink to="/ecosystem" className="mt-4">
              How the parts fit together
            </TextLink>
          </>
        }
      >
        <RuledList>
          {REPOSITORIES.map((repo) => (
            <RuledRow key={repo.title} title={repo.title} to={repo.to} meta={repo.licence}>
              {repo.text}
            </RuledRow>
          ))}
        </RuledList>
        <p className="mt-8 max-w-measure text-pretty">
          John security-tests VisionFlow himself, and brings the same approach to agents that teams already run.
        </p>
        <TextLink to="/agent-security" className="mt-3">
          How agent security works
        </TextLink>
      </Section>

      <CtaBand title="Have a problem worth testing?">
        Send a few lines about it. We will arrange a call to scope it before proposing any work.
      </CtaBand>
    </SiteLayout>
  );
};

export default Research;
