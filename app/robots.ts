import type { MetadataRoute } from 'next'
import { absoluteUrl, siteUrl } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/dashboard', '/api/', '/login', '/olvide', '/restablecer'] }],
    sitemap: absoluteUrl('/sitemap.xml'),
    host: siteUrl(),
  }
}
