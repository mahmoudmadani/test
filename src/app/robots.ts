import { MetadataRoute } from 'next';
 
export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://aqarat-ca877.web.app';

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/admin/',
        '/buyer/',
        '/seller/',
        '/properties/new',
        '/properties/edit/',
        '/payment/',
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
