/**
 * Open Graph Meta Tags Utility
 * Generates dynamic OG and Twitter Card meta tags for social sharing
 */

import { SITE_FACTS } from "@/data/site-facts";
import { VENUE, type VenuePhoto } from "@/data/venue";

export interface OGMetaConfig {
  title: string;
  description: string;
  url?: string;
  image?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  type?: 'website' | 'article' | 'product';
  siteName?: string;
  locale?: string;
  twitterCard?: 'summary' | 'summary_large_image' | 'app' | 'player';
  twitterSite?: string;
  twitterCreator?: string;
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  section?: string;
  tags?: string[];
}

const DEFAULT_CONFIG: Partial<OGMetaConfig> = {
  siteName: 'dreamlab AI Consulting Ltd.',
  locale: 'en_GB',
  twitterCard: 'summary_large_image',
  twitterSite: '@thedreamlab',
  twitterCreator: '@thedreamlab',
  type: 'website',
};

const BASE_URL = 'https://dreamlab-ai.com';

type SocialImage = Pick<OGMetaConfig, 'image' | 'imageAlt' | 'imageWidth' | 'imageHeight'>;

/** A photograph from src/data/venue.ts as a social card, with its real size. */
const photo = ({ src, alt, width, height }: VenuePhoto): SocialImage => ({
  image: `${BASE_URL}${src}`,
  imageAlt: alt,
  imageWidth: width,
  imageHeight: height,
});

const DEFAULT_IMAGE = photo(VENUE.aerialHouseWide);

/** Size assumed for a page that names its own image without giving one. */
const CARD_SIZE = { imageWidth: 1200, imageHeight: 630 };

/**
 * Title, description and social card of every page. The titles and descriptions
 * are what search results show, so they follow the wording on the pages.
 */
export const PAGE_OG_CONFIGS = {
  home: {
    title: 'AI & Agents Residential Training in the Lake District | dreamlab',
    description: `Bring your team to the Lake District. Leave with a working prototype. One to three days, up to ${SITE_FACTS.teamMax} people, from ${SITE_FACTS.priceResidentialFrom} ${SITE_FACTS.priceResidentialUnit}. Led by Dr John O'Hare.`,
    url: `${BASE_URL}/`,
    ...DEFAULT_IMAGE,
  },
  programmes: {
    title: 'AI Training Programmes, Lake District | dreamlab',
    description: `Residential AI training in the Lake District, led by Dr John O'Hare. ${SITE_FACTS.programmes} programmes in AI agents, agent security, data, immersive work and creative technology, from ${SITE_FACTS.priceResidentialFrom} ${SITE_FACTS.priceResidentialUnit}.`,
    url: `${BASE_URL}/programmes`,
    ...photo(VENUE.openPlan),
  },
  agentSecurity: {
    title: 'AI Agent Security Training, Lake District | dreamlab',
    description: `Secure your AI agents before you give them real access. One to three days for up to four people: threat model, permissions and approval design, and prioritised findings. From ${SITE_FACTS.priceResidentialFrom} per person per day.`,
    url: `${BASE_URL}/agent-security`,
    ...photo(VENUE.dining),
  },
  coCreate: {
    title: 'Build Sprints, Consulting and Co-creation | dreamlab',
    description: `Build it with us: one-day build sprints from ${SITE_FACTS.priceSprintFrom}, and longer consulting and co-creation priced to scope. Led by Dr John O'Hare, with specialists brought in for your problem.`,
    url: `${BASE_URL}/co-create`,
    ...photo(VENUE.lounge),
  },
  research: {
    title: 'Research: the Octave lab and open-source AI agents | dreamlab',
    description:
      "Footage from Octave, the University of Salford mixed-reality lab where Dr John O'Hare was Technical Director from 2007 to 2022, with his co-authored book and open-source agent work.",
    url: `${BASE_URL}/research`,
    image: `${BASE_URL}/images/showcase/showcase-0.webp`,
    imageAlt: 'People standing inside a projected network of data in the Octave lab',
    imageWidth: 1920,
    imageHeight: 1085,
  },
  ecosystem: {
    title: 'VisionFlow, the open-source agent stack | dreamlab',
    description:
      'VisionFlow, the open-source agent stack behind dreamlab: how agents sign requests, how people review changes, what can be checked, and the code for each part.',
    url: `${BASE_URL}/ecosystem`,
    ...DEFAULT_IMAGE,
  },
  workshops: {
    title: 'Free Self-Guided AI Workshops | dreamlab',
    description: 'Free self-guided AI curriculum covering AI APIs, Claude Code, Codex, local AI, RAG, agents, testing, publishing and AI search discovery. No registration required.',
    url: `${BASE_URL}/workshops`,
    ...DEFAULT_IMAGE,
  },
  team: {
    title: "Dr John O'Hare and the Specialist Team | dreamlab",
    description:
      "Dr John O'Hare founded and leads dreamlab. Meet him, and the specialists in AI, security, immersive work, sound and engineering who join for your problem.",
    url: `${BASE_URL}/team`,
    ...photo(VENUE.front),
  },
  testimonials: {
    title: 'Testimonials | dreamlab',
    description:
      'What a course attendee, Gorton Monastery and others have said about working with dreamlab, in their own words.',
    url: `${BASE_URL}/testimonials`,
    ...DEFAULT_IMAGE,
  },
  ventures: {
    title: 'Ventures: Build Your Product With Us | dreamlab',
    description:
      "For founders and small teams with a hard technical problem: a one-day build sprint, a residential in the Lake District or longer work with Dr John O'Hare.",
    url: `${BASE_URL}/ventures`,
    ...photo(VENUE.back),
  },
  contact: {
    title: 'Request a Call | dreamlab',
    description:
      'Tell us what your team wants to build, fix or understand. Request a call by form or email, and we usually reply within two working days.',
    url: `${BASE_URL}/contact`,
    ...photo(VENUE.front),
  },
  privacy: {
    title: 'Privacy Policy | dreamlab',
    description: 'What this website sends, who can read it, where it goes and how to have it removed.',
    url: `${BASE_URL}/privacy`,
    ...DEFAULT_IMAGE,
  },
} satisfies Record<string, OGMetaConfig>;

/**
 * Generates workshop-specific OG config
 */
export function getWorkshopOGConfig(workshopId: string, workshopTitle: string, workshopDescription: string, pageSlug?: string): OGMetaConfig {
  return {
    title: `${workshopTitle} | dreamlab AI Workshops`,
    description: workshopDescription,
    url: `${BASE_URL}/workshops/${workshopId}${pageSlug ? `/${pageSlug}` : ''}`,
    ...DEFAULT_IMAGE,
    type: 'article',
    section: 'Workshops',
  };
}

/**
 * Merges custom config with defaults
 */
export function mergeOGConfig(config: Partial<OGMetaConfig>): OGMetaConfig {
  const merged = {
    ...DEFAULT_CONFIG,
    ...(config.image ? CARD_SIZE : DEFAULT_IMAGE),
    ...config,
    image: config.image || DEFAULT_IMAGE.image,
  } as OGMetaConfig;
  return merged.url ? { ...merged, url: canonicalUrl(merged.url) } : merged;
}

/**
 * Prerendered routes are served from `<route>/index.html`, and GitHub Pages
 * 301-redirects `/route` to `/route/`. Canonical URLs therefore carry the
 * trailing slash so they name the 200 response, not the redirect.
 */
export function canonicalUrl(url: string): string {
  const parsed = new URL(url, BASE_URL);
  if (parsed.origin !== BASE_URL || parsed.pathname === '/' || parsed.pathname.endsWith('/')) return url;
  parsed.pathname += '/';
  return parsed.toString();
}

/**
 * Updates document meta tags for OG and Twitter Cards
 * Call this function in useEffect to update meta tags dynamically
 */
export function updateOGMetaTags(config: Partial<OGMetaConfig>): void {
  const mergedConfig = mergeOGConfig(config);

  // Helper to update or create meta tag
  const setMetaTag = (property: string, content: string, isName = false): void => {
    const selector = isName ? `meta[name="${property}"]` : `meta[property="${property}"]`;
    let element = document.querySelector(selector) as HTMLMetaElement | null;

    if (!element) {
      element = document.createElement('meta');
      if (isName) {
        element.setAttribute('name', property);
      } else {
        element.setAttribute('property', property);
      }
      document.head.appendChild(element);
    }

    element.setAttribute('content', content);
  };

  // Update document title
  document.title = mergedConfig.title;

  // Standard meta tags
  setMetaTag('description', mergedConfig.description, true);

  // Open Graph tags
  setMetaTag('og:type', mergedConfig.type || 'website');
  setMetaTag('og:url', mergedConfig.url || window.location.href);
  setMetaTag('og:title', mergedConfig.title);
  setMetaTag('og:description', mergedConfig.description);
  setMetaTag('og:image', mergedConfig.image || '');
  setMetaTag('og:image:width', String(mergedConfig.imageWidth));
  setMetaTag('og:image:height', String(mergedConfig.imageHeight));
  setMetaTag('og:image:alt', mergedConfig.imageAlt || mergedConfig.title);
  setMetaTag('og:site_name', mergedConfig.siteName || DEFAULT_CONFIG.siteName!);
  setMetaTag('og:locale', mergedConfig.locale || DEFAULT_CONFIG.locale!);

  // Twitter Card tags
  setMetaTag('twitter:card', mergedConfig.twitterCard || 'summary_large_image', true);
  setMetaTag('twitter:url', mergedConfig.url || window.location.href, true);
  setMetaTag('twitter:title', mergedConfig.title, true);
  setMetaTag('twitter:description', mergedConfig.description, true);
  setMetaTag('twitter:image', mergedConfig.image || '', true);
  setMetaTag('twitter:image:alt', mergedConfig.imageAlt || mergedConfig.title, true);

  if (mergedConfig.twitterSite) {
    setMetaTag('twitter:site', mergedConfig.twitterSite, true);
  }
  if (mergedConfig.twitterCreator) {
    setMetaTag('twitter:creator', mergedConfig.twitterCreator, true);
  }

  // Article-specific tags
  if (mergedConfig.type === 'article') {
    if (mergedConfig.publishedTime) {
      setMetaTag('article:published_time', mergedConfig.publishedTime);
    }
    if (mergedConfig.modifiedTime) {
      setMetaTag('article:modified_time', mergedConfig.modifiedTime);
    }
    if (mergedConfig.author) {
      setMetaTag('article:author', mergedConfig.author);
    }
    if (mergedConfig.section) {
      setMetaTag('article:section', mergedConfig.section);
    }
    if (mergedConfig.tags && mergedConfig.tags.length > 0) {
      mergedConfig.tags.forEach(tag => {
        setMetaTag('article:tag', tag);
      });
    }
  }

  // Update canonical URL
  let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.setAttribute('href', mergedConfig.url || window.location.href);

  // A client-side navigation must not retain the previous route's schema or
  // Markdown alternate. The organisation graph is shared across the site.
  let schema = document.getElementById('route-structured-data');
  if (!schema) {
    schema = document.createElement('script');
    schema.setAttribute('type', 'application/ld+json');
    schema.id = 'route-structured-data';
    document.head.appendChild(schema);
  }
  schema.textContent = generateStructuredData(mergedConfig);
  document.querySelector('link[rel="alternate"][type="text/markdown"]')?.remove();
  const lessonPath = new URL(mergedConfig.url || window.location.href).pathname;
  if (/^\/workshops\/[^/]+\/[^/]+\.md\/?$/.test(lessonPath)) {
    const alternate = document.createElement('link');
    alternate.rel = 'alternate';
    alternate.type = 'text/markdown';
    alternate.href = lessonPath.replace('/workshops/', '/data/workshops/').replace(/\/$/, '');
    document.head.appendChild(alternate);
  }
}

/**
 * Generates structured data for a page (JSON-LD)
 */
export function generateStructuredData(config: OGMetaConfig, additionalData?: Record<string, unknown>): string {
  const baseData = {
    '@context': 'https://schema.org',
    '@type': /\/workshops\/[^/]+/.test(config.url || '') ? 'LearningResource' : 'WebPage',
    '@id': `${config.url}#page`,
    name: config.title,
    description: config.description,
    url: config.url,
    image: config.image,
    publisher: {
      '@id': `${BASE_URL}/#organisation`,
    },
    inLanguage: 'en-GB',
    ...(/\/workshops\/[^/]+/.test(config.url || '') ? { isAccessibleForFree: true } : {}),
    ...additionalData,
  };

  return JSON.stringify(baseData, null, 2);
}
