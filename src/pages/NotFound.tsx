import { useEffect } from "react";
import { useLocation } from "react-router";
import { ArrowRight } from "lucide-react";
import { ButtonLink, Heading, PageIntro, RuledList, SiteLayout, SmartLink } from "@/components/site";

const DESTINATIONS = [
  { title: "Programmes", to: "/programmes", text: "Residential training and build sprints." },
  { title: "Agent security", to: "/agent-security", text: "Find what your AI agents can reach, and limit it." },
  { title: "Co-create", to: "/co-create", text: "Longer work alongside your team." },
  { title: "Research", to: "/research", text: "Work you can inspect." },
  { title: "Team", to: "/team", text: "Who you would be working with." },
  { title: "Free workshops", to: "/workshops", text: "The self-guided curriculum." },
  { title: "Contact", to: "/contact", text: "Ask a question or request a call." },
];

const NotFound = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Page not found | dreamlab AI";

    if (import.meta.env.DEV) {
      console.warn("404: route not found", pathname);
    }

    return () => {
      document.title = previousTitle;
    };
  }, [pathname]);

  return (
    <SiteLayout>
      <PageIntro
        eyebrow="Error 404"
        title="Page not found"
        lede="There is nothing at this address. The page may have moved, or the link may be mistyped."
        aside={
          <nav aria-labelledby="destinations">
            <Heading id="destinations" size={3} className="mb-4">
              Where to go next
            </Heading>
            <RuledList>
              {DESTINATIONS.map((d) => (
                <li key={d.to} className="border-t border-dlm-hairline">
                  <SmartLink to={d.to} className="group flex min-h-11 items-center justify-between gap-4 py-3">
                    <span>
                      <span className="block font-medium text-dlm-fg group-hover:text-dlm-bright">{d.title}</span>
                      <span className="block text-pretty text-small text-dlm-muted">{d.text}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-dlm-bright" aria-hidden="true" />
                  </SmartLink>
                </li>
              ))}
            </RuledList>
          </nav>
        }
      >
        <p className="mb-8 break-all font-mono text-small text-dlm-muted">{pathname}</p>
        <ButtonLink to="/">Go to the home page</ButtonLink>
      </PageIntro>
    </SiteLayout>
  );
};

export default NotFound;
