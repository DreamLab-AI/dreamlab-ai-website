import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Minus, Plus, RotateCcw } from "lucide-react";
import { VENUE } from "@/data/venue";
import { cn } from "@/lib/utils";
import { Button } from "../Button";
import type { HouseScene } from "./scene";
import { STOPS, type LabItemId, type Stop, type StopId } from "./tour";

export interface HouseTourProps {
  className?: string;
  /** Replaces the first sentence under the viewer. The terrain credit always stays. */
  caption?: string;
}

type Phase = "poster" | "loading" | "ready" | "unsupported" | "failed";

const HOUSE_URL = "/models/fairfield-house.glb";
const SITE_URL = "/models/fairfield-site.glb";
const SURROUND_URL = "/models/fairfield-surround.glb";
/** The models plus the viewer code, as sent over the network. */
const DOWNLOAD_SIZE = { full: "3.0 MB", withoutLandscape: "1.8 MB" };

/** The landscape is the largest file and the least needed, so a visitor saving data is spared it. */
const savesData = () =>
  typeof navigator !== "undefined" &&
  Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

const MODEL_LABEL: Record<StopId, string> = {
  house:
    "3D model of Fairfield House from the garden: a white rendered house with slate roofs, a lower gabled wing and a first-floor terrace.",
  grounds:
    "3D model of Fairfield House in its grounds: paved terraces, a gravel yard, stone walls, a lane and trees.",
  above: "3D model of Fairfield House from above: slate roofs, the first-floor terrace and the gravel yard.",
  lab: "3D model of Fairfield House with the wing cut away to show a schematic lab: an LED wall, speakers on a truss, a rack of GPUs, and a table with four chairs.",
};

/** Asks before anything is downloaded, and gives the test context straight back. */
function hasWebGL2() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const number = (index: number) => String(index + 1).padStart(2, "0");

const IconButton = ({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    className="inline-flex h-11 w-11 items-center justify-center rounded-control border border-dlm-hairline2 text-dlm-fg transition-colors hover:border-dlm-fg [&_svg]:h-4 [&_svg]:w-4"
  >
    {children}
  </button>
);

const Facts = ({ facts }: { facts: string[] }) => (
  <ul className="mt-4 space-y-1.5 font-mono text-xs text-dlm-muted">
    {facts.map((fact) => (
      <li key={fact}>{fact}</li>
    ))}
  </ul>
);

/** Every caption as a plain list, for browsers that cannot show the model. */
const StopList = () => (
  <ol className="mt-stack grid gap-x-10 md:grid-cols-2">
    {STOPS.map((stop, i) => (
      <li key={stop.id} className="border-t border-dlm-hairline py-6">
        <h3 className="text-heading text-dlm-fg">
          <span className="mr-3 font-mono text-xs font-medium text-dlm-muted">{number(i)}</span>
          {stop.title}
        </h3>
        <p className="mt-2 text-small text-dlm-body">{stop.text}</p>
        <Facts facts={stop.facts} />
        {stop.items && (
          <dl className="mt-4 space-y-2 text-small">
            {stop.items.map((item) => (
              <div key={item.id}>
                <dt className="font-medium text-dlm-fg">{item.label}</dt>
                <dd className="text-dlm-body">{item.fact}</dd>
              </div>
            ))}
          </dl>
        )}
      </li>
    ))}
  </ol>
);

/**
 * A short tour of Fairfield House and the lab in 3D. Until the visitor asks for
 * it this is a photograph and a button, and neither three.js nor the models are
 * loaded.
 */
const HouseTour = ({ className, caption }: HouseTourProps) => {
  const [phase, setPhase] = useState<Phase>("poster");
  const [progress, setProgress] = useState(0);
  const [grounds, setGrounds] = useState<"loading" | "ready" | "failed">("loading");
  const [landscape, setLandscape] = useState<"pending" | "shown" | "absent">("pending");
  const [stopId, setStopId] = useState<StopId>("house");
  const [item, setItem] = useState<LabItemId | null>(null);
  // Each start gets a new canvas: a lost or released WebGL context cannot be reused.
  const [attempt, setAttempt] = useState(0);
  const viewer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<HouseScene | null>(null);

  const start = () => {
    // The start button goes away, so keep keyboard focus in the viewer.
    viewer.current?.focus({ preventScroll: true });
    if (!hasWebGL2()) {
      setPhase("unsupported");
      return;
    }
    setProgress(0);
    setGrounds("loading");
    setLandscape("pending");
    setStopId("house");
    setItem(null);
    setPhase("loading");
    setAttempt((n) => n + 1);
  };

  useEffect(() => {
    const target = canvas.current;
    if (!attempt || !target) return;
    const abort = new AbortController();
    const { signal } = abort;
    const fail = () => {
      if (signal.aborted) return;
      abort.abort(); // stops the downloads and disposes the scene
      setPhase("failed");
    };

    void (async () => {
      try {
        const { createHouseScene } = await import("./scene");
        if (signal.aborted) return;
        const created = await createHouseScene({
          canvas: target,
          houseUrl: HOUSE_URL,
          siteUrl: SITE_URL,
          surroundUrl: savesData() ? undefined : SURROUND_URL,
          signal,
          reducedMotion: prefersReducedMotion,
          onProgress: (fraction) => setProgress(Math.round(fraction * 100)),
          onContextLost: fail,
          onPick: setItem,
        });
        scene.current = created;
        setPhase("ready");
        created.siteLoaded.then(
          () => setGrounds("ready"),
          () => !signal.aborted && setGrounds("failed"),
        );
        created.surroundLoaded.then(
          () => setLandscape("shown"),
          () => !signal.aborted && setLandscape("absent"),
        );
      } catch {
        fail();
      }
    })();

    return () => {
      abort.abort();
      scene.current = null;
    };
  }, [attempt]);

  useEffect(() => {
    scene.current?.highlight(item);
  }, [item]);

  const visit = (id: StopId) => {
    setStopId(id);
    setItem(null);
    scene.current?.goTo(id);
  };

  const ready = phase === "ready";
  const fallback = phase === "unsupported" || phase === "failed";
  // Without the landscape the captions describe the site alone.
  const stops: Stop[] = STOPS.map((s) => (landscape === "absent" ? { ...s, ...s.withoutLandscape } : s));
  const stop = stops.find(({ id }) => id === stopId) as Stop;
  const selected = stop.items?.find(({ id }) => id === item);

  const status = {
    poster: "",
    loading: "Loading the 3D model.",
    ready: {
      loading: "The house is ready. Adding the grounds.",
      failed: "The grounds did not load, so the house is shown alone.",
      ready: landscape === "pending" ? "Adding the landscape around it." : "The 3D model is ready.",
    }[grounds],
    unsupported: "This browser cannot show 3D graphics, so here is the photograph instead.",
    failed: "The 3D model could not be shown, so here is the photograph instead.",
  }[phase];

  return (
    <figure className={className}>
      <div
        ref={viewer}
        role="group"
        aria-label="Tour of Fairfield House"
        tabIndex={-1}
        className="overflow-hidden rounded-frame border border-dlm-hairline focus:outline-none lg:grid lg:grid-cols-[minmax(0,1fr)_21rem]"
      >
        <div className="relative aspect-square bg-dlm-sunken sm:aspect-[4/3] lg:aspect-auto lg:min-h-[44.25rem]">
          <img
            {...VENUE.aerialHouse}
            sizes="(min-width: 1344px) 57rem, (min-width: 1024px) 65vw, 100vw"
            loading="lazy"
            decoding="async"
            aria-hidden={ready || undefined}
            className={cn(
              "absolute inset-0 h-full w-full object-cover object-[55%_60%] transition-opacity duration-700 motion-reduce:transition-none",
              ready && "opacity-0",
            )}
          />
          {(phase === "loading" || ready) && (
            <canvas
              key={attempt}
              ref={canvas}
              role="img"
              aria-label={MODEL_LABEL[stopId]}
              aria-hidden={!ready || undefined}
              className={cn(
                "absolute inset-0 h-full w-full cursor-grab transition-opacity duration-700 active:cursor-grabbing motion-reduce:transition-none",
                !ready && "opacity-0",
              )}
            />
          )}
        </div>

        <div className="flex flex-col border-t border-dlm-hairline lg:border-l lg:border-t-0">
          {!ready && (
            <div className="flex flex-1 flex-col p-5 lg:p-6">
              <h3 className="text-heading text-dlm-fg">The 3D tour</h3>
              <ol className="mt-4 text-small text-dlm-body">
                {!fallback &&
                  STOPS.map(({ id, title }, i) => (
                    <li key={id} className="flex gap-3 border-t border-dlm-hairline py-2.5">
                      <span className="font-mono text-xs leading-[1.45rem] text-dlm-muted">{number(i)}</span>
                      {title}
                    </li>
                  ))}
              </ol>
              <div className="mt-6 lg:mt-auto">
                {phase === "poster" && (
                  <>
                    <Button onClick={start} className="w-full">
                      Explore the house in 3D
                    </Button>
                    <p className="mt-3 font-mono text-xs text-dlm-muted">{savesData() ? DOWNLOAD_SIZE.withoutLandscape : DOWNLOAD_SIZE.full} download</p>
                  </>
                )}
                {phase === "loading" && (
                  <div className="font-mono text-xs text-dlm-muted">
                    <p className="flex justify-between">
                      <span>Loading the house</span>
                      <span className="tabular-nums">{progress}%</span>
                    </p>
                    <div
                      role="progressbar"
                      aria-label="Loading the house"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={progress}
                      className="mt-3 h-0.5 bg-dlm-hairline"
                    >
                      <div className="h-full bg-dlm-action" style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                )}
                {fallback && <p className="text-small text-dlm-body">{status}</p>}
                {phase === "failed" && (
                  <Button variant="secondary" onClick={start} className="mt-4 w-full">
                    Try again
                  </Button>
                )}
              </div>
            </div>
          )}

          {ready && (
            <>
              {/* Straight under the picture on a phone, so that it is always in reach. */}
              <div className="border-b border-dlm-hairline p-4 lg:order-last lg:border-b-0 lg:border-t lg:px-6">
                <div role="group" aria-label="Move the model" className="flex gap-2">
                  <IconButton label="Rotate left" onClick={() => scene.current?.rotate(30)}>
                    <ArrowLeft aria-hidden="true" />
                  </IconButton>
                  <IconButton label="Rotate right" onClick={() => scene.current?.rotate(-30)}>
                    <ArrowRight aria-hidden="true" />
                  </IconButton>
                  <IconButton label="Zoom in" onClick={() => scene.current?.zoom(0.8)}>
                    <Plus aria-hidden="true" />
                  </IconButton>
                  <IconButton label="Zoom out" onClick={() => scene.current?.zoom(1.25)}>
                    <Minus aria-hidden="true" />
                  </IconButton>
                  <IconButton label="Reset view" onClick={() => scene.current?.goTo(stopId)}>
                    <RotateCcw aria-hidden="true" />
                  </IconButton>
                </div>
                <p className="mt-3 text-xs text-dlm-muted">
                  {grounds === "ready" && landscape !== "pending" ? "Drag to turn. Pinch, or Ctrl + scroll, to zoom." : status}
                </p>
              </div>

              <div
                role="group"
                aria-label="Tour stops"
                className="grid grid-cols-2 gap-px border-b border-dlm-hairline bg-dlm-hairline lg:grid-cols-1"
              >
                {stops.map(({ id, title }, i) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={id === stopId}
                    onClick={() => visit(id)}
                    className={cn(
                      "flex min-h-12 items-center gap-3 bg-dlm-base px-4 py-2 text-left text-small font-medium transition-colors focus-visible:outline-offset-[-3px] lg:px-6",
                      id === stopId
                        ? "text-dlm-fg shadow-[inset_2px_0_0_rgb(var(--dlm-action))]"
                        : "text-dlm-muted hover:text-dlm-fg",
                    )}
                  >
                    <span className={cn("font-mono text-xs", id === stopId && "text-dlm-bright")}>{number(i)}</span>
                    {title}
                  </button>
                ))}
              </div>

              <div className="flex-1 p-5 lg:min-h-[21rem] lg:p-6">
                <div aria-live="polite">
                  <h3 className="text-heading text-dlm-fg">{stop.title}</h3>
                  <p className="mt-2 text-small text-dlm-body">{stop.text}</p>
                </div>
                <Facts facts={stop.facts} />
                {stop.items && (
                  <>
                    <div role="group" aria-label="Lab equipment" className="mt-5 grid grid-cols-2 gap-2">
                      {stop.items.map(({ id, label }) => (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={id === item}
                          onClick={() => setItem(id === item ? null : id)}
                          className={cn(
                            "min-h-11 rounded-control border px-3 text-left text-small font-medium transition-colors",
                            id === item
                              ? "border-dlm-action text-dlm-bright"
                              : "border-dlm-hairline2 text-dlm-fg hover:border-dlm-fg",
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <p aria-live="polite" className="mt-3 min-h-[4.5rem] text-small text-dlm-body">
                      {selected ? selected.fact : "Choose an item to pick it out in the room."}
                    </p>
                  </>
                )}
              </div>
            </>
          )}
        </div>
        <p role="status" className="sr-only">
          {status}
        </p>
      </div>

      {fallback && <StopList />}

      <figcaption className="mt-3 max-w-measure text-small text-dlm-muted">
        {caption ?? "A model of Fairfield House, built from survey data and photographs."}{" "}
        Terrain: Environment Agency LiDAR, Open Government Licence v3.0.{" "}
        Ground colour beyond the site derived from Esri World Imagery (Esri, Maxar, Earthstar Geographics, and the GIS User Community).
      </figcaption>
    </figure>
  );
};

export default HouseTour;
