import type { MetadataRoute } from 'next'

// Plate pages are left crawlable on purpose: they carry a noindex tag, which
// crawlers can only see if robots.txt lets them fetch the page.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/report', '/review'] },
  }
}
