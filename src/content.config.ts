import { defineCollection, reference } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { CAMPAIGN_NAVIGATION, type CampaignId } from './config';

// Every campaign in CAMPAIGN_NAVIGATION, so adding one there is enough.
const campaignIds = Object.keys(CAMPAIGN_NAVIGATION) as [CampaignId, ...CampaignId[]];

// The part of a cover to keep in view when the hero crops it: horizontal, then vertical.
const focus = z.string().regex(/^(left|center|right|\d{1,3}%)( (top|center|bottom|\d{1,3}%))?$/, 'Use a horizontal then a vertical position, such as "40% 30%" or "left center".').optional();

const posts = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    cover: z.string().optional().nullable(),
    focus,
    date: z.union([z.date(), z.string()]),
    tags: z.preprocess(
      (val) => {
        if (!val) return [];
        if (typeof val === 'string') return [val];
        if (Array.isArray(val)) return val;
        return [];
      },
      z.array(z.string())
    ).default([]),
    class: z.string().optional(),
    subclass: z.string().optional(),
    author: reference('authors'), // Type-safe reference to an author document
    current: z.string().optional(),
    navigation: z.union([z.boolean(), z.string()]).optional(),
    layout: z.string().optional(),
    disqus: z.boolean().optional(),
    // Blades in the Dark score debrief: the Case File drawn above the post's prose
    // (src/components/ScoreCaseFile.astro; how-to in docs/post-authoring.md). Only what
    // this one score changed. Standing crew state (Tier, hold, upgrades) belongs on the
    // Crew page. Payoff and fallout follow Deep Cuts' crew phase.
    score: z.object({
      number: z.number().int().positive().optional(),
      outcome: z.enum(['clean', 'messy', 'botched', 'abandoned']),
      target: z.string(),
      // The target's faction; linked to its dossier on the campaign's Scoundrels page if it has one.
      faction: z.string().optional(),
      tier: z.number().int().min(0).max(6).optional(),
      where: z.string().optional(),
      client: z.string().optional(),
      // What the crew knew going in: player knowledge only, the repo is public.
      situation: z.string().optional(),
      // The scoundrels on the job, by the name the table uses (alias, else name).
      crew: z.array(z.string()).default([]),
      plan: z.string(),
      detail: z.string().optional(),
      engagement: z.enum(['desperate', 'risky', 'controlled', 'critical']).optional(),
      payoff: z.object({
        coin: z.number().int().min(0).default(0),
        tithe: z.number().int().min(0).default(0),
        rep: z.number().int().min(0).default(0),
        // Heat marked on the crew sheet, after any reduction.
        heat: z.number().int().min(0).default(0),
        heatReduced: z.number().int().min(0).default(0),
        heatReducedBy: z.string().optional(),
        // Wanted level after the score; leave out to hide the cell.
        wanted: z.number().int().min(0).max(4).optional(),
      }).optional(),
      // Status changes this score caused. `now` is the status after the change.
      factions: z.array(z.object({
        faction: z.string(),
        change: z.number().int().min(-3).max(3),
        now: z.number().int().min(-3).max(3).optional(),
        why: z.string().optional(),
      })).default([]),
      // Deep Cuts only brings one in at Heat 6+ or when the fiction calls for it; leave out for "None called".
      entanglement: z.string().optional(),
    }).optional(),
  }),
});

const authors = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/authors' }),
  schema: z.object({
    username: z.string(),
    name: z.string(),
    bio: z.string().optional(),
    picture: z.string().optional().nullable(),
    location: z.string().optional(),
    url: z.union([z.string(), z.boolean()]).optional(),
    url_full: z.union([z.string(), z.boolean()]).optional(),
    facebook: z.union([z.string(), z.boolean()]).optional(),
    twitter: z.union([z.string(), z.boolean()]).optional(),
    cover: z.union([z.string(), z.boolean()]).optional(),
  }),
});

const tags = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/tags' }),
  schema: z.object({
    name: z.string(),
    description: z.union([z.string(), z.boolean()]).optional(),
    cover: z.union([z.string(), z.boolean()]).optional(),
  }),
});

// Shared fields for a Blades NPC: who they are, where, and a 2:3 portrait.
// Leave out width/height: the build fills in the image's real size from the media manifest.
// `hidden: true` keeps someone off the built page (cards, standings, counts, links) until
// they're revealed. It is not a secret: the source repo is public.
const portrait = {
  name: z.string(), description: z.string(), district: z.string(),
  image: z.string(), width: z.number().optional(), height: z.number().optional(),
  hidden: z.boolean().default(false),
};
// A personal tie between one NPC and one player character, named in `of`. `vice` marks the
// NPC as that character's vice purveyor.
const relationship = z.object({ kind: z.enum(['friend', 'rival', 'vice']), of: z.string().trim().min(1) });

// Standalone pages: prose in Markdown, optional structured sections in frontmatter.
const pages = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(), cover: z.string().nullable().optional(),
    focus,
    // Link-preview (Open Graph) image, when it should differ from the cover or there is none.
    image: z.string().nullable().optional(),
    description: z.string().optional(), sourceId: z.string().optional(),
    // Pages with a template need no .astro file: src/pages/[slug].astro builds them at /<file name>/.
    // Pages without one are built by their own hand-written file in src/pages/.
    template: z.enum(['scoundrels', 'crew']).optional(),
    campaign: z.enum(campaignIds).default('city-of-mist'),
    campaignSection: z.enum(['overview', 'rules', 'neighborhoods', 'people', 'gazette', 'cast', 'crew', 'scoundrels', 'resources']).optional(),
    // Crew page (template: crew): the crew sheet facts. Leave a field null until it's decided.
    crew: z.object({
      type: z.string().nullable().default(null),
      lair: z.string().nullable().default(null),
      tier: z.string().nullable().default(null),
      huntingGrounds: z.string().nullable().default(null),
      reputation: z.string().nullable().default(null),
    }).optional(),
    chapters: z.array(z.object({ chapter: z.string(), title: z.string(), href: z.string().nullable() })).default([]),
    people: z.array(z.object({
      name: z.string(), mythos: z.string().nullable(), mythosStruck: z.boolean(),
      neighborhood: z.string().nullable(), image: z.string(), width: z.number().optional(), height: z.number().optional(),
      sheet: z.string().nullable(),
    })).default([]),
    // Blades in the Dark NPC gallery (/the-jacks-scoundrels/). Faction status runs -3 (war) to +3 (allies).
    scoundrels: z.array(z.discriminatedUnion('kind', [
      // A faction, represented by one person. `via` names the contact who brought the crew to it.
      // `status` is the crew's standing with the faction; `relationships` are the representative's
      // own ties to player characters, which leave that standing alone.
      z.object({
        kind: z.literal('faction'), faction: z.string(), teaser: z.string(), status: z.number().int().min(-3).max(3),
        via: z.string().nullable().default(null), ...portrait,
        relationships: z.array(relationship).default([]),
      }),
      // The crew's favorite contact, with the faction relationships that came with them.
      z.object({
        kind: z.literal('contact'), title: z.string(), ...portrait,
        associations: z.array(z.object({ faction: z.string(), note: z.string(), status: z.number().int().min(-3).max(3) })).default([]),
      }),
      // One NPC can have a different relationship with each player character.
      z.object({
        kind: z.literal('npc'), title: z.string(), ...portrait,
        relationships: z.array(relationship).min(1),
      }),
      // Legacy one-relationship form; existing entries do not need to migrate.
      z.object({ kind: z.enum(['friend', 'rival']), title: z.string(), of: z.string(), ...portrait }),
    ])).default([]),
  }),
});

// Blades in the Dark player characters (crew pages). One YAML file per scoundrel in
// src/content/characters/; `campaigns` lists every campaign the character plays in
// (empty for a character who has left play: they stay on file but show on no crew page).
// Only things that hold steady between sessions belong here: stress, harm, trauma and
// xp are left to the real character sheets.
const ACTIONS = ['hunt', 'study', 'survey', 'tinker', 'finesse', 'prowl', 'skirmish', 'wreck', 'attune', 'command', 'consort', 'sway'] as const;
const tie = z.object({ name: z.string(), title: z.string() }).nullable().default(null);
const characters = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{yaml,yml}', base: './src/content/characters' }),
  schema: z.object({
    // The character's full name, kept on record in their dossier.
    name: z.string(),
    // The shorter name the table uses. Cards, headings and links use it when set, else `name`.
    alias: z.string().nullable().default(null),
    playbook: z.enum(['Cutter', 'Hound', 'Leech', 'Lurk', 'Slide', 'Spider', 'Whisper']),
    campaigns: z.array(z.enum(campaignIds)).default([]),
    player: z.string().nullable().default(null),
    // A character the GM drafted and the player hasn't signed off on yet.
    draft: z.boolean().default(false),
    // Kept off the Crew pages (cards, Who to Call) until revealed. Not a secret: the repo is public.
    hidden: z.boolean().default(false),
    concept: z.string().nullable().default(null),
    personality: z.string().nullable().default(null),
    heritage: z.string().nullable().default(null),
    background: z.string().nullable().default(null),
    vice: z.string().nullable().default(null),
    look: z.string().nullable().default(null),
    // A short bio in the character's dossier. Blank lines separate paragraphs; *italic* and
    // **bold** work. Shared by every campaign the character plays in.
    bio: z.string().nullable().default(null),
    // Total rating per action: the playbook's starting dots plus the points assigned.
    actions: z.partialRecord(z.enum(ACTIONS), z.number().int().min(0).max(4)).default({}),
    // Shown under the action ratings, e.g. when only the starting dots are known.
    actionsNote: z.string().nullable().default(null),
    // Special abilities in the order they were taken: the starting one first, then any
    // bought with playbook advances. Leave empty until one is chosen.
    abilities: z.array(z.object({ name: z.string(), text: z.string() })).default([]),
    // Linked to the matching dossier on the same campaign's Scoundrels page, if there is one.
    friend: tie,
    rival: tie,
    image: z.string().nullable().default(null),
    // Optional: the build fills in the image's real size from the media manifest.
    width: z.number().optional(),
    height: z.number().optional(),
  }),
});

export const collections = {
  characters,
  pages,
  posts,
  authors,
  tags,
};
