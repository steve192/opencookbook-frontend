// Every URL of the site and every external link lives here.
import { languages, type Lang } from './languages.ts';
import { TOOLS, pageSlug, type ToolId } from './tools.ts';

export const SITE_URL = 'https://cookpal.io';

export const links = {
  app: '/app/',
  signup: '/app/signup',
  imprint: '/app/legal/imprint',
  privacy: '/app/legal/privacy',
  terms: '/app/legal/terms',
  github: 'https://github.com/steve192/opencookbook',
  githubCompose: 'https://github.com/steve192/opencookbook/tree/main/compose',
  envReference: 'https://raw.githubusercontent.com/steve192/opencookbook/main/compose/.env',
  apk: 'https://github.com/steve192/opencookbook-frontend/releases/latest',
  homeAssistant: 'https://github.com/steve192/cookpal-home-assistant',
  googlePlay: 'https://play.google.com/store/apps/details?id=com.sterul.opencookbook',
} as const;

/** A kitchen tool's screen in the app. */
export const appToolLink = (slug: string) => `${links.app}tools/${slug}`;

// Opens external links in a new tab.
export const linkTarget = (href: string) => (href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {});

export type PageKey = 'home' | 'selfHosting' | ToolId;
type PagePaths = Record<Lang, string>;

// Where each language keeps its pages.
const sections: Record<Lang, { home: string; selfHosting: string; tools: string }> = {
  en: { home: '/', selfHosting: '/self-hosting/', tools: '/tools/' },
  de: { home: '/de/', selfHosting: '/de/selbst-hosten/', tools: '/de/kuechenhelfer/' },
  fr: { home: '/fr/', selfHosting: '/fr/auto-hebergement/', tools: '/fr/outils/' },
};

const inEveryLanguage = (path: (lang: Lang) => string) =>
  Object.fromEntries(languages.map((lang) => [lang, path(lang)])) as PagePaths;

// The localized versions of each page; the sitemap and the build test use the same list.
export const pagePaths: Record<PageKey, PagePaths> = {
  home: inEveryLanguage((lang) => sections[lang].home),
  selfHosting: inEveryLanguage((lang) => sections[lang].selfHosting),
  ...(Object.fromEntries(
    TOOLS.map((tool) => [tool.id, inEveryLanguage((lang) => `${sections[lang].tools}${pageSlug(tool, lang)}/`)]),
  ) as Record<ToolId, PagePaths>),
};

/** The language versions of a page as absolute URLs; English is the default. */
export const alternates = (page: PageKey) => [
  ...languages.map((lang) => ({ hreflang: lang, href: new URL(pagePaths[page][lang], SITE_URL).href })),
  { hreflang: 'x-default', href: new URL(pagePaths[page].en, SITE_URL).href },
];
