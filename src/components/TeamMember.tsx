import { Plus } from "lucide-react";

export interface TeamMemberProps {
  id: string;
  name: string;
  role: string;
  imageSrc: string;
  /** The bio, one string per paragraph. */
  bio: string[];
}

/**
 * One specialist: portrait, name, role, and the bio in a native disclosure.
 * The portrait sits outside the summary so its alt text is not read as part of
 * the control's name.
 */
export const TeamMember = ({ id, name, role, imageSrc, bio }: TeamMemberProps) => (
  <li
    id={`team-${id}`}
    className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-x-4 border-t border-dlm-hairline py-4 lg:grid-cols-[5rem_minmax(0,1fr)]"
  >
    <img
      src={imageSrc}
      alt={`Portrait of ${name}`}
      width={512}
      height={512}
      loading="lazy"
      decoding="async"
      className="aspect-square h-auto w-full rounded-frame bg-dlm-raised object-cover"
    />
    <details className="group">
      <summary className="flex min-h-[4.5rem] cursor-pointer list-none items-start justify-between gap-3 lg:min-h-20 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block font-medium text-dlm-fg transition-colors group-hover:text-dlm-bright">{name}</span>{" "}
          {role && <span className="mt-0.5 block text-pretty text-small text-dlm-muted">{role}</span>}
        </span>
        <Plus
          className="mt-1 h-4 w-4 shrink-0 text-dlm-bright transition-transform group-open:rotate-45"
          aria-hidden="true"
        />
      </summary>
      <div className="space-y-3 pb-3 pt-2 text-small text-dlm-body">
        {bio.map((paragraph) => (
          <p key={paragraph} className="text-pretty">
            {paragraph}
          </p>
        ))}
      </div>
    </details>
  </li>
);
