/**
 * Language-aware content. Arabic entries live next to the English ones in an
 * `ar/` folder with the same file name (src/content/events/ar/founding-trials.md).
 * If an Arabic entry is missing, the English one is shown, so nothing breaks.
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from '../i18n/ui';

type Coll = 'events' | 'athletes' | 'news';

export const slugOf = (e: { id: string }) => e.id.replace(/^ar\//, '');

export async function localized<C extends Coll>(coll: C, lang: Lang): Promise<CollectionEntry<C>[]> {
  const all = (await getCollection(coll)) as CollectionEntry<C>[];
  const en = all.filter((e) => !e.id.startsWith('ar/'));
  if (lang === 'en') return en;
  const ar = new Map(all.filter((e) => e.id.startsWith('ar/')).map((e) => [slugOf(e), e]));
  return en.map((e) => ar.get(slugOf(e)) ?? e);
}

/** Static paths for event pages, shared by /events/[slug] and /ar/events/[slug]. */
export async function eventPaths(lang: Lang) {
  const events = await localized('events', lang);
  return events.map((event, i) => ({
    params: { slug: slugOf(event) },
    props: { event, n: i, others: events.filter((e) => e.id !== event.id && e.data.status !== 'past').slice(0, 2) },
  }));
}

export async function athletePaths(lang: Lang) {
  const athletes = (await localized('athletes', lang)).sort((a, b) => a.data.order - b.data.order);
  return athletes.map((athlete, i) => ({
    params: { slug: slugOf(athlete) },
    props: { athlete, n: i + 1, others: athletes.filter((a) => a.id !== athlete.id).slice(0, 3) },
  }));
}

export async function newsPaths(lang: Lang) {
  const posts = (await localized('news', lang)).sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
  return posts.map((post, i) => ({
    params: { slug: slugOf(post) },
    props: { post, more: posts.filter((x) => x.id !== post.id).slice(0, 3) },
  }));
}
