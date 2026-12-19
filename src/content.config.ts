import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Content lives in src/content/<collection>/*.md — edit or add files there.
 * `sample: true` marks placeholder entries; they render with a "Sample" tag
 * so nothing invented is ever presented as fact. Delete or replace them.
 */

const events = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/events' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      tier: z.enum(['Open Trial', 'City Circuit', 'National Championship', 'International', 'Exhibition']),
      status: z.enum(['upcoming', 'announced', 'live', 'past']),
      date: z.coerce.date().optional(),
      dateLabel: z.string().optional(), // e.g. "Date to be announced"
      city: z.string(),
      country: z.string().default('United Arab Emirates'),
      venue: z.string().optional(),
      summary: z.string(),
      format: z.array(z.string()).default([]),
      cover: image().optional(),
      registrationUrl: z.string().optional(),
      ticketsUrl: z.string().optional(),
      gallery: z.array(image()).default([]),
      featured: z.boolean().default(false),
      /** Show a bracket of this size on the event page (8, 16 or 32 slots). */
      bracket: z.union([z.literal(8), z.literal(16), z.literal(32)]).optional(),
      /** Entrant names by seed (index 0 = seed 1). Leave empty until the draw. */
      entrants: z.array(z.string()).default([]),
      sample: z.boolean().default(false),
    }),
});

const athletes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/athletes' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      nickname: z.string().optional(),
      city: z.string(),
      style: z.string(), // playing style descriptor, not a statistic
      quote: z.string().optional(),
      summary: z.string(),
      photo: image().optional(),
      appId: z.string().optional(), // used to build the official app profile link
      instagram: z.string().optional(),
      featured: z.boolean().default(false),
      order: z.number().default(99),
      sample: z.boolean().default(false),
    }),
});

const news = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/news' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      category: z.enum(['Announcement', 'Organization', 'Events', 'Partnerships', 'Media']),
      summary: z.string(),
      cover: image().optional(),
      sample: z.boolean().default(false),
    }),
});

export const collections = { events, athletes, news };
