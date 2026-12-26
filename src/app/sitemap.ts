import type { MetadataRoute } from 'next';
import { INITIAL_RESOURCES } from '@/data/resources';
import { ROADMAPS } from '@/data/roadmaps';

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://dev-vault-solve-x7.vercel.app').replace(/\/$/, '');

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes = [
    '/',
    '/career',
    '/career/dsa',
    '/career/interview',
    '/career/opportunities',
    '/career/resume',
    '/collections',
    '/discussions',
    '/profile',
    '/projects',
    '/resources',
    '/roadmaps',
    '/showcase',
  ].map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: now,
    changeFrequency: (path === '/' ? 'daily' : 'weekly') as MetadataRoute.Sitemap[number]['changeFrequency'],
    priority: path === '/' ? 1 : 0.7,
  }));

  const resourceRoutes = INITIAL_RESOURCES.map((resource) => ({
    url: `${siteUrl}/resources/${resource.id}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.6,
  }));

  const roadmapRoutes = ROADMAPS.map((roadmap) => ({
    url: `${siteUrl}/roadmaps/${roadmap.id}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.6,
  }));

  // Dynamic user/project/showcase/discussion IDs are DB-backed; omitted to avoid stale/unauthenticated build-time fetches.
  return [...staticRoutes, ...resourceRoutes, ...roadmapRoutes];
}
