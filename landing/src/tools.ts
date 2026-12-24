import type { Lang } from './languages';

// The kitchen tools with a landing page. The slugs must match the app's routes, /app/tools/<slug>.
export type ToolId =
  | 'pizzaDough'
  | 'bread'
  | 'yeastConverter'
  | 'ovenConverter'
  | 'partyPlanner'
  | 'seasonalCalendar'
  | 'coffee'
  | 'tea';

export type ToolCategory = 'baking' | 'converters' | 'planning' | 'drinks';

export interface ToolDefinition {
  id: ToolId;
  category: ToolCategory;
  /** Path segment in the app and of the English page. */
  slug: string;
  /** Path segment of the page in each other language. */
  translatedSlugs: Record<Exclude<Lang, 'en'>, string>;
}

export const TOOL_CATEGORIES: readonly ToolCategory[] = ['baking', 'converters', 'planning', 'drinks'];

export const TOOLS: readonly ToolDefinition[] = [
  { id: 'pizzaDough', category: 'baking', slug: 'pizza-dough', translatedSlugs: { de: 'pizzateig-rechner', fr: 'calcul-pate-a-pizza' } },
  { id: 'bread', category: 'baking', slug: 'bread', translatedSlugs: { de: 'brot-rechner', fr: 'calculateur-pain' } },
  { id: 'yeastConverter', category: 'baking', slug: 'yeast-converter', translatedSlugs: { de: 'hefe-umrechner', fr: 'convertisseur-levure' } },
  { id: 'ovenConverter', category: 'converters', slug: 'oven-converter', translatedSlugs: { de: 'backofen-umrechner', fr: 'convertisseur-four' } },
  { id: 'partyPlanner', category: 'planning', slug: 'party-planner', translatedSlugs: { de: 'party-mengenrechner', fr: 'quantites-par-personne' } },
  { id: 'seasonalCalendar', category: 'planning', slug: 'seasonal-calendar', translatedSlugs: { de: 'saisonkalender', fr: 'calendrier-des-saisons' } },
  { id: 'coffee', category: 'drinks', slug: 'coffee', translatedSlugs: { de: 'kaffee-rechner', fr: 'dosage-cafe' } },
  { id: 'tea', category: 'drinks', slug: 'tea', translatedSlugs: { de: 'tee-rechner', fr: 'infusion-the' } },
];

/** Path segment of a tool's page in a language. */
export const pageSlug = (tool: ToolDefinition, lang: Lang) => (lang === 'en' ? tool.slug : tool.translatedSlugs[lang]);

export const toolsOf = (category: ToolCategory) => TOOLS.filter((tool) => tool.category === category);
