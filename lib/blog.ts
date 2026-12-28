import { SITE_TIME_ZONE } from './timeZone.ts'
// Small helpers shared by the Blog collection and the /blog pages.

/** "Été à l'Atelier #3!" -> "ete-a-l-atelier-3" */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // strip accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '')
}


export function formatPostDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: SITE_TIME_ZONE,
  })
}
