import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { cn } from "@/lib/utils";

export interface LabClipProps {
  /** File name shared by the video and its poster, without extension. */
  file: string;
  title: string;
  /** What the clip shows. */
  children: string;
  /** Running time, e.g. "2:18". */
  duration: string;
  /** The poster's own pixel size. */
  poster: { width: number; height: number };
  /** Shows the text as a plain caption, where the page already gives the title. */
  bare?: boolean;
  className?: string;
}

/**
 * A lab clip: a lazy poster with one play button, replaced by the native player
 * when pressed. Nothing of the video is fetched before that, and it is muted.
 */
export const LabClip = ({ file, title, children, duration, poster, bare, className }: LabClipProps) => {
  const [open, setOpen] = useState(false);
  const player = useRef<HTMLVideoElement>(null);

  // The button has gone, so hand keyboard focus to the player.
  useEffect(() => {
    if (open) player.current?.focus();
  }, [open]);

  return (
    <figure
      className={cn(
        // On phones a clip is a compact row until it is opened.
        !bare && !open && "grid grid-cols-[9rem_minmax(0,1fr)] gap-x-4 sm:block",
        className,
      )}
    >
      <div className="relative aspect-video self-start overflow-hidden rounded-frame bg-black">
        {open ? (
          <video
            ref={player}
            className="h-full w-full object-contain"
            src={`/data/media/videos/${file}.mp4`}
            poster={`/images/portfolio/${file}-thumb.webp`}
            aria-label={title}
            tabIndex={0}
            controls
            autoPlay
            muted
            playsInline
          />
        ) : (
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={`Play video: ${title}, ${duration}`}
            className="group absolute inset-0 h-full w-full focus-visible:outline-offset-[-4px]"
          >
            <img
              src={`/images/portfolio/${file}-thumb.webp`}
              alt=""
              width={poster.width}
              height={poster.height}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
            <span
              className={cn(
                "absolute inline-flex items-center rounded-control bg-dlm-base font-mono text-[0.8125rem] tabular-nums text-dlm-fg transition-colors group-hover:bg-dlm-action group-hover:text-dlm-ink",
                bare
                  ? "bottom-3 left-3 h-11 gap-2.5 px-3 sm:bottom-5 sm:left-5"
                  : "bottom-1.5 left-1.5 h-7 gap-1.5 px-2 sm:bottom-3 sm:left-3 sm:h-9 sm:gap-2.5 sm:px-3",
              )}
              aria-hidden="true"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {duration}
            </span>
          </button>
        )}
      </div>
      {bare ? (
        <figcaption className="mt-3 text-small text-dlm-muted">{children}</figcaption>
      ) : (
        <figcaption className={open ? "mt-4" : "sm:mt-4"}>
          <h3 className="font-medium text-dlm-fg">{title}</h3>
          <p className="mt-1 text-pretty text-small text-dlm-body">{children}</p>
        </figcaption>
      )}
    </figure>
  );
};
