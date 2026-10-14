import type { MetadataRoute } from 'next'
import { THEMES } from '@/lib/catalog'
import { CONTENT_UPDATED, absoluteUrl } from '@/lib/site'

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(CONTENT_UPDATED)
  return [
    { url: absoluteUrl('/'), lastModified, changeFrequency: 'weekly', priority: 1 },
    ...THEMES.map(theme => ({ url: absoluteUrl(`/temas/${theme.id}`), lastModified, changeFrequency: 'monthly' as const, priority: 0.7 })),
    { url: absoluteUrl('/registro'), lastModified, changeFrequency: 'monthly', priority: 0.6 },
    { url: absoluteUrl('/terminos'), lastModified, changeFrequency: 'yearly', priority: 0.2 },
    { url: absoluteUrl('/privacidad'), lastModified, changeFrequency: 'yearly', priority: 0.2 },
  ]
}
