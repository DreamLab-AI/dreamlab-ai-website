import { cn } from "@/lib/utils";

export interface PhotoProps {
  src: string;
  alt: string;
  /** Intrinsic pixel size: reserves the space before the file arrives. */
  width: number;
  height: number;
  srcSet?: string;
  /** Rendered width, e.g. "(min-width: 1024px) 40rem, 100vw". */
  sizes?: string;
  caption?: string;
  /** For the one photo at the top of a page: loads eagerly, at high priority. */
  priority?: boolean;
  /** Tailwind classes that crop the image: "aspect-[21/9] object-[50%_60%]". */
  crop?: string;
  className?: string;
}

/**
 * A framed photograph with an optional caption, lazy by default. Venue photos
 * come ready to spread: <Photo {...VENUE.front} caption="..." />.
 */
export const Photo = ({ caption, priority, crop, className, alt, ...img }: PhotoProps) => (
  <figure className={className}>
    <img
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      // React 18 only passes the lowercase attribute through without a warning.
      {...(priority ? { fetchpriority: "high" } : {})}
      {...img}
      className={cn("h-auto w-full rounded-frame bg-dlm-raised object-cover", crop)}
    />
    {caption && <figcaption className="mt-3 text-small text-dlm-muted">{caption}</figcaption>}
  </figure>
);
