import { useState, useEffect, useMemo } from "react";
import workshopList from '@/data/workshop-list.json';
import { SITE_FACTS } from "@/data/site-facts";
import { PROGRAMMES as programmes, TRACKS } from "@/data/programmes";
import { useLocation } from "react-router";
import { Link } from "@/components/SlashLink";
import { Header } from "@/components/Header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Rocket,
  Brain,
  Globe,
  Glasses,
  ShieldCheck,
  Palette,
  Building2,
  ArrowRight,
  Clock,
  Users,
  CheckCircle2,
  Layers,
  Factory,
  Clapperboard,
  Shield,
  Landmark,
} from "lucide-react";
import { jsonLd } from "@/lib/json-ld";
import { useOGMeta } from "@/hooks/useOGMeta";
import { useIsMobileSync } from "@/hooks/use-mobile";
import { MobileActionBar, BarPrimary } from "@/components/MobileActionBar";

// ──────────────────────────────────────────────────────────────
// Outcome categories — the primary navigation
// ──────────────────────────────────────────────────────────────

const trackStyles = [
  {
    id: "scale-innovation",
    icon: Rocket,
    gradient: "from-amber-600 to-orange-400",
    accentColor: "text-amber-400",
    borderColor: "border-amber-500/30",
    accentBg: "bg-amber-500/10",
    alsoSee: ["operationalise-ai", "data-decisions"],
  },
  {
    id: "operationalise-ai",
    icon: Brain,
    gradient: "from-sky-600 to-cyan-400",
    accentColor: "text-sky-400",
    borderColor: "border-sky-500/30",
    accentBg: "bg-sky-500/10",
    alsoSee: ["scale-innovation", "secure-infrastructure"],
  },
  {
    id: "data-decisions",
    icon: Globe,
    gradient: "from-teal-600 to-emerald-400",
    accentColor: "text-teal-400",
    borderColor: "border-teal-500/30",
    accentBg: "bg-teal-500/10",
    alsoSee: ["operationalise-ai", "immersive-experiences"],
  },
  {
    id: "immersive-experiences",
    icon: Glasses,
    gradient: "from-purple-600 to-violet-400",
    accentColor: "text-purple-400",
    borderColor: "border-purple-500/30",
    accentBg: "bg-purple-500/10",
    alsoSee: ["creative-production", "data-decisions"],
  },
  {
    id: "secure-infrastructure",
    icon: ShieldCheck,
    gradient: "from-green-600 to-emerald-400",
    accentColor: "text-green-400",
    borderColor: "border-green-500/30",
    accentBg: "bg-green-500/10",
    alsoSee: ["operationalise-ai", "scale-innovation"],
  },
  {
    id: "creative-production",
    icon: Palette,
    gradient: "from-pink-600 to-rose-400",
    accentColor: "text-pink-400",
    borderColor: "border-pink-500/30",
    accentBg: "bg-pink-500/10",
    alsoSee: ["immersive-experiences", "operationalise-ai"],
  },
];

// Titles and copy come from the data file; only the styling lives here.
const outcomeCategories = TRACKS.map((track) => ({
  ...track,
  ...trackStyles.find((s) => s.id === track.id)!,
}));

// ──────────────────────────────────────────────────────────────
// Sector lenses
// ──────────────────────────────────────────────────────────────

const sectors = [
  { id: "all", label: "All Outcomes", icon: Layers },
  { id: "construction", label: "Construction & Built Environment", icon: Building2 },
  { id: "defence", label: "Defence & Government", icon: Shield },
  { id: "media", label: "Media & Entertainment", icon: Clapperboard },
  { id: "manufacturing", label: "Manufacturing & Operations", icon: Factory },
];

// ──────────────────────────────────────────────────────────────
// TRL bar component
// ──────────────────────────────────────────────────────────────

const TRLBadge = ({ range }: { range: string }) => {
  const [low, high] = range.split("-").map(Number);
  let label = "Emerging";
  let cls = "bg-purple-500/20 text-purple-300 border-purple-500/30";
  if (low >= 5) { label = "Deployment-Ready"; cls = "bg-amber-500/20 text-amber-300 border-amber-500/30"; }
  else if (low >= 4) { label = "Maturing"; cls = "bg-sky-500/20 text-sky-300 border-sky-500/30"; }
  else if (high >= 6) { label = "Developing"; cls = "bg-teal-500/20 text-teal-300 border-teal-500/30"; }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}>
      TRL {low}-{high} · {label}
    </span>
  );
};

// ──────────────────────────────────────────────────────────────
// Mobile surface (≤767px) — mobile redesign, SCREENS.md §03/§04
// Desktop stays byte-identical below; this branch never mounts on md+.
// ──────────────────────────────────────────────────────────────

// Course ideas for a track = the programmes tagged with that outcome category.
// No sector filtering on mobile (eight items don't need it — SCREENS.md §03).
const coursesForTrack = (categoryId: string) =>
  programmes.filter((p) => p.categories.some((c) => c === categoryId));

/* §03 · Programmes list — pushed intro + one detail row per track. */
const ProgrammesListMobile = () => (
  <>
    {/* Intro */}
    <section id="main-content" className="pt-11 px-6 pb-6" aria-label="Programmes intro">
      <h1 className="text-m-h1s text-[#FAFAFA] [text-wrap:pretty]">
        {SITE_FACTS.programmes} residential ideas to spark your own.
      </h1>
      <p className="text-m-body text-white/[0.62] mt-4">
        Agentics, spatial computing, rapid prototyping and distributed systems — every course
        is unique, shaped around the team and the problem you bring.
      </p>
    </section>

    {/* Detail rows → track detail */}
    <section className="px-6" aria-label="Tracks">
      {outcomeCategories.map((cat) => {
        const count = coursesForTrack(cat.id).length;
        if (count === 0) return null;
        return (
          <Link
            key={cat.id}
            to={`/programmes#${cat.id}`}
            className="block py-[18px] border-t border-dlm-hairline"
          >
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[18px] font-semibold text-[#FAFAFA] leading-snug">
                {cat.title}
              </span>
              <span className="text-[13px] font-mono tabular-nums text-white/55 shrink-0">
                {count}
              </span>
            </div>
            <p className="text-[14px] leading-[1.55] text-white/55 mt-1">{cat.value}</p>
          </Link>
        );
      })}
    </section>

    {/* Not sure which? */}
    <section className="px-6 pt-11 pb-11" aria-label="Not sure which">
      <h2 className="text-[18px] font-semibold text-[#FAFAFA]">Not sure which?</h2>
      <p className="text-[15px] leading-[1.6] text-white/60 mt-2 mb-5">
        Skip the catalogue. Tell us the problem you are bringing and we will shape the right
        residential around it.
      </p>
      <Link
        to="/contact"
        className="flex items-center justify-center h-[52px] rounded-[10px] border border-white/[0.16] text-[#FAFAFA] text-[16px] transition-colors active:bg-white/[0.05]"
      >
        Describe your challenge
      </Link>
    </section>
  </>
);

/* §04 · Track detail — single track keyed by the #<track-id> hash. */
const TrackDetailMobile = ({ track }: { track: (typeof outcomeCategories)[number] }) => {
  const courses = coursesForTrack(track.id);
  const nn = String(outcomeCategories.findIndex((c) => c.id === track.id) + 1).padStart(2, "0");

  return (
    <div className="pb-safe-bar">
      {/* Header */}
      <section id="main-content" className="pt-11 px-6 pb-7" aria-label={track.title}>
        <p className="text-m-meta font-mono uppercase text-dlm-bright mb-4">
          Track {nn} · {courses.length} course idea{courses.length !== 1 ? "s" : ""}
        </p>
        <h1 className="text-m-h1s text-[#FAFAFA] [text-wrap:pretty]">{track.value}</h1>
        <p className="text-[16px] leading-[1.6] text-white/[0.62] mt-4">
          These are starting points, not a catalogue. Every course is shaped around your team
          and the problem you bring.
        </p>
      </section>

      {/* Course detail rows — real programme data */}
      <section className="px-6" aria-label="Course ideas">
        {courses.map((prog) => (
          <div key={prog.slug} className="py-[18px] border-t border-dlm-hairline">
            <h2 className="text-[17px] font-semibold text-[#FAFAFA] leading-snug">
              {prog.title}
            </h2>
            <p className="text-[14px] leading-[1.55] text-white/55 mt-1">{prog.description}</p>
            <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-white/55 mt-2">
              {prog.duration} · {prog.format} · Price on application
            </p>
          </div>
        ))}
      </section>

      {/* Who teaches it */}
      <section className="px-6 pt-11" aria-label="Who teaches it">
        <h2 className="text-[18px] font-semibold text-[#FAFAFA]">Who teaches it</h2>
        <p className="text-[15px] leading-[1.6] text-white/60 mt-2">
          Every residential is led in person by our resident specialists — Emmy nominees, PhD
          researchers and industry practitioners who build this work daily.{" "}
          <Link to="/team" className="inline-flex items-center gap-1 text-dlm-bright">
            Meet the team <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </p>
      </section>

      {/* Sticky action bar */}
      <MobileActionBar>
        <BarPrimary label="Enquire about this track" to="/contact" />
      </MobileActionBar>
    </div>
  );
};

const ProgrammesMobile = () => {
  const { hash } = useLocation();
  const track = hash ? outcomeCategories.find((c) => c.id === hash.slice(1)) : undefined;
  return track ? <TrackDetailMobile track={track} /> : <ProgrammesListMobile />;
};

// ──────────────────────────────────────────────────────────────
// Desktop surface (md and up) — unchanged from the shipped site
// ──────────────────────────────────────────────────────────────

const ProgrammesDesktop = () => {
  const { hash } = useLocation();
  const [activeSector, setActiveSector] = useState("all");
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  // Scroll to hash on load
  useEffect(() => {
    if (hash) {
      const id = hash.slice(1);
      setExpandedCategory(id);
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  }, [hash]);

  // Filter programmes by sector
  const filteredProgrammes = useMemo(() => {
    if (activeSector === "all") return programmes;
    return programmes.filter(p => p.sectors.includes(activeSector));
  }, [activeSector]);

  // Get programmes for a category
  const programmesForCategory = (categoryId: string) =>
    filteredProgrammes.filter(p => p.categories.some((c) => c === categoryId));

  // Count all visible programmes (deduplicated)
  const visibleCount = filteredProgrammes.length;

  return (
    <>
      {/* Hero */}
      <section className="relative pt-24 sm:pt-28 pb-12 sm:pb-16 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-transparent to-cyan-500/10" />
        <div className="container relative z-10 px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-6 bg-gradient-to-r from-purple-400 via-cyan-400 to-teal-400 inline-block text-transparent bg-clip-text px-4">
              Co-design your learning path.
            </h1>
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground mb-4 max-w-3xl mx-auto px-4">
              Every course is bespoke, built for you around deep tech modules. {visibleCount} residential programmes delivered by {SITE_FACTS.specialists} specialists at our Lake District facility, each mapped to Innovate UK Technology Readiness Levels.
            </p>
            <p className="text-sm text-muted-foreground/60 mb-8">
              We're outcome driven, able to combine modules across categories to fit your needs.
              {SITE_FACTS.pricingNote}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center px-4">
              <Button size="lg" asChild className="min-h-[44px]">
                <Link to="/contact">Start a Conversation</Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="min-h-[44px]">
                <Link to="/co-create">Design a Custom Engagement</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Sector Lenses — sticky filter bar */}
      <div className="sticky top-[var(--header-height,4rem)] z-40 bg-background/80 backdrop-blur-xl border-b border-white/10">
        <div className="container px-4">
          <div className="flex items-center gap-2 overflow-x-auto py-3 scrollbar-none">
            {sectors.map((s) => {
              const Icon = s.icon;
              const isActive = activeSector === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => { setActiveSector(s.id); setExpandedCategory(null); }}
                  className={`flex shrink-0 items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                    isActive
                      ? "bg-gradient-to-r from-purple-500 to-cyan-500 text-white shadow-lg shadow-purple-500/20"
                      : "text-muted-foreground hover:text-foreground hover:bg-white/10"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Outcome Categories */}
      <section className="py-12 md:py-16" aria-label="Programme outcomes">
        <div className="container max-w-6xl mx-auto px-4">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
            {outcomeCategories.map((cat) => {
              const Icon = cat.icon;
              const catProgrammes = programmesForCategory(cat.id);
              const isExpanded = expandedCategory === cat.id;
              if (catProgrammes.length === 0) return null;

              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    setExpandedCategory(isExpanded ? null : cat.id);
                    if (!isExpanded) {
                      setTimeout(() => {
                        const el = document.getElementById(cat.id);
                        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                      }, 50);
                    }
                  }}
                  className={`group relative text-left bg-white/5 backdrop-blur border rounded-2xl p-6 transition-all hover:scale-[1.02] hover:shadow-xl hover:shadow-purple-500/10 ${
                    isExpanded ? `${cat.borderColor} border-opacity-100 bg-white/10` : "border-white/10 hover:border-purple-500/30"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl ${cat.accentBg} flex items-center justify-center flex-shrink-0`}>
                      <Icon className={`w-6 h-6 ${cat.accentColor}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className={`text-lg font-semibold mb-1 group-hover:${cat.accentColor} transition-colors`}>
                        {cat.title}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{cat.value}</p>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-xs text-muted-foreground/60">{catProgrammes.length} programme{catProgrammes.length !== 1 ? "s" : ""}</span>
                        <ArrowRight className={`w-4 h-4 ${cat.accentColor} transition-transform ${isExpanded ? "rotate-90" : "group-hover:translate-x-1"}`} />
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Expanded Category Detail */}
          {outcomeCategories.map((cat) => {
            const catProgrammes = programmesForCategory(cat.id);
            if (expandedCategory !== cat.id || catProgrammes.length === 0) return null;
            const Icon = cat.icon;

            return (
              <section
                key={cat.id}
                id={cat.id}
                className="mb-16 scroll-mt-40"
                aria-label={cat.title}
              >
                {/* Category header */}
                <div className="flex items-center gap-4 mb-8">
                  <div className={`w-14 h-14 shrink-0 rounded-xl bg-gradient-to-br ${cat.gradient} flex items-center justify-center`}>
                    <Icon className="w-7 h-7 text-white" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-2xl sm:text-3xl font-bold">{cat.title}</h2>
                    <p className="text-muted-foreground">{cat.value}</p>
                  </div>
                </div>

                {/* Programme cards */}
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {catProgrammes.map((prog) => {
                    const otherCategories = prog.categories.filter(c => c !== cat.id);
                    return (
                      <div
                        key={prog.slug}
                        className={`relative bg-white/5 backdrop-blur border ${cat.borderColor} rounded-xl p-6 hover:bg-white/10 transition-all`}
                      >
                        {/* TRL badge — in flow on mobile (the badge is wider than
                            the space pr-40 reserves, so absolute positioning
                            crushes and overlaps the title on a one-column grid) */}
                        <div className="mb-2 sm:mb-0 sm:absolute sm:top-4 sm:right-4">
                          <TRLBadge range={prog.trl} />
                        </div>

                        <h3 className="text-lg font-bold mb-1 sm:pr-40">{prog.title}</h3>

                        {/* Partnership badge */}
                        {prog.partnership && (
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-[10px] text-muted-foreground uppercase tracking-wider">with</span>
                            <img src={prog.partnership.logo} alt={prog.partnership.name} className="h-4 w-auto" />
                          </div>
                        )}

                        {/* Duration + format */}
                        <div className="flex items-center gap-4 mb-3 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {prog.duration}</span>
                          <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {prog.format}</span>
                        </div>

                        <p className="text-foreground/80 text-sm leading-relaxed mb-4">{prog.description}</p>

                        {/* Outcomes */}
                        <div className="mb-4">
                          <ul className="space-y-1.5">
                            {prog.outcomes.map((outcome) => (
                              <li key={outcome} className="flex items-start gap-2 text-sm">
                                <CheckCircle2 className={`w-4 h-4 ${cat.accentColor} flex-shrink-0 mt-0.5`} />
                                <span className="text-foreground/80">{outcome}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Instructors */}
                        <p className="text-xs text-muted-foreground mb-3">
                          <span className="font-medium">Instructors:</span> {prog.instructors}
                        </p>

                        {/* Multi-category indicator */}
                        {otherCategories.length > 0 && (
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground/60">
                            <Layers className="w-3 h-3" />
                            <span>Also in: {otherCategories.map(cId => {
                              const other = outcomeCategories.find(o => o.id === cId);
                              return other?.title.split(" ").slice(0, 2).join(" ");
                            }).join(", ")}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* "You might also need" cross-links */}
                <div className="mt-8 p-6 rounded-xl bg-gradient-to-br from-purple-500/5 to-cyan-500/5 border border-purple-500/10">
                  <p className="text-sm font-medium text-muted-foreground mb-3">Complete your journey</p>
                  <div className="flex flex-wrap gap-3">
                    {cat.alsoSee.map((linkedId) => {
                      const linked = outcomeCategories.find(o => o.id === linkedId);
                      if (!linked) return null;
                      const LinkedIcon = linked.icon;
                      const linkedCount = programmesForCategory(linkedId).length;
                      if (linkedCount === 0) return null;
                      return (
                        <button
                          key={linkedId}
                          onClick={() => {
                            setExpandedCategory(linkedId);
                            setTimeout(() => {
                              const el = document.getElementById(linkedId);
                              if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                            }, 50);
                          }}
                          className={`flex items-center gap-2 px-4 py-2 rounded-lg border ${linked.borderColor} bg-background/50 hover:bg-white/10 transition-all text-sm`}
                        >
                          <LinkedIcon className={`w-4 h-4 ${linked.accentColor}`} />
                          <span>{linked.title}</span>
                          <Badge variant="outline" className="text-xs ml-1">{linkedCount}</Badge>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Category CTA */}
                <div className="mt-6 text-center">
                  <Link
                    to="/contact"
                    className={`inline-flex items-center text-sm font-medium ${cat.accentColor} hover:underline gap-1`}
                  >
                    Enquire about {cat.title.toLowerCase()} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </section>
            );
          })}

          {/* Empty state when sector filters everything */}
          {expandedCategory && programmesForCategory(expandedCategory).length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No programmes match this combination. <button onClick={() => setActiveSector("all")} className="text-purple-400 hover:underline">Show all sectors</button></p>
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="py-12 md:py-16 border-t border-purple-500/10" aria-label="How it works">
        <div className="container max-w-5xl mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-10">How It Works</h2>
          <div className="grid sm:grid-cols-3 gap-8">
            {[
              { step: "01", title: "Choose your outcome", desc: "Pick the business result you need. Programmes span multiple outcomes, so start wherever feels right." },
              { step: "02", title: "Select programmes", desc: "Mix and match across categories. We will recommend combinations that fit your team size, timeline, and challenge." },
              { step: "03", title: "Residential delivery", desc: "1-3 days at our Lake District facility. Your team works alongside our specialists in a focused, distraction-free environment." },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="text-4xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 inline-block text-transparent bg-clip-text mb-3">{item.step}</div>
                <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Self-Guided Workshops Banner */}
      <section className="py-12 md:py-16 bg-gradient-to-b from-background to-purple-950/10" aria-label="Self-guided workshops">
        <div className="container max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">Looking for Self-Guided Learning?</h2>
          <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
            Our self-paced workshop catalogue covers AI-powered knowledge work across {workshopList.length} modules. An accessible entry point for individuals and small teams.
          </p>
          <Button size="lg" variant="outline" asChild className="min-h-[44px]">
            <Link to="/workshops">
              Browse Workshops <ArrowRight className="ml-2 w-4 h-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 md:py-20">
        <div className="container max-w-4xl mx-auto px-4">
          <div className="bg-gradient-to-r from-cyan-600 to-purple-600 rounded-2xl p-8 md:p-12 text-center text-white">
            <h2 className="text-2xl md:text-3xl font-bold mb-4">
              Not sure where to start?
            </h2>
            <p className="text-lg mb-8 max-w-2xl mx-auto opacity-90">
              Every engagement starts with a conversation. We will scope the right combination of outcomes, programmes, and team composition for your challenge.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" variant="secondary" asChild>
                <Link to="/contact">Start a Conversation</Link>
              </Button>
              <Button size="lg" variant="outline" className="bg-white/10 text-white border-white/20 hover:bg-white/20" asChild>
                <Link to="/co-create">View Engagement Models</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-background border-t" role="contentinfo">
        <div className="container px-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-muted-foreground">
              &copy; {new Date().getFullYear()} dreamlab AI Consulting Ltd. All rights reserved.
            </p>
            <div className="flex space-x-6">
              <Link to="/privacy" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Privacy Policy</Link>
              <Link to="/testimonials" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Impact Stories</Link>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
};

// ──────────────────────────────────────────────────────────────
// Page component — shared shell, gates the mobile/desktop surface
// ──────────────────────────────────────────────────────────────

// Course list for search engines; mirrors the visible catalogue. Price is POA,
// so offers carry no amount.
const COURSES_JSON_LD = jsonLd({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  itemListElement: programmes.map((p, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    item: {
      '@type': 'Course',
      name: p.title,
      description: p.description,
      url: 'https://dreamlab-ai.com/programmes/',
      provider: { '@type': 'Organization', name: 'dreamlab AI Consulting Ltd', sameAs: 'https://dreamlab-ai.com/' },
      offers: { '@type': 'Offer', category: 'Paid', availability: 'https://schema.org/InStock', description: SITE_FACTS.pricingNote },
      hasCourseInstance: {
        '@type': 'CourseInstance',
        courseMode: 'Onsite',
        courseWorkload: p.duration,
        location: {
          '@type': 'Place',
          name: 'dreamlab, Lake District',
          address: { '@type': 'PostalAddress', addressRegion: 'Cumbria', addressCountry: 'GB' },
        },
      },
    },
  })),
});

const Programmes = () => {
  useOGMeta({
    title: "Programmes | dreamlab Applied Innovation Lab",
    description: "Outcome-based residential programmes spanning enterprise innovation, AI deployment, geospatial intelligence, immersive experiences, cyber infrastructure, and creative production. TRL 2-8, Lake District facility.",
    url: "https://dreamlab-ai.com/programmes",
  });

  const isMobile = useIsMobileSync();

  return (
    <div className="min-h-screen bg-background text-foreground pt-14 md:pt-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: COURSES_JSON_LD }} />
      <Header />
      {isMobile ? <ProgrammesMobile /> : <ProgrammesDesktop />}
    </div>
  );
};

export default Programmes;
