import type { MetadataRoute } from 'next';
import { DISHES } from '@/lib/menu';
import { SITE_URL } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['/', ...DISHES.map((dish) => `/product/${dish.slug}`), '/about'];
  return paths.map((path) => ({ url: new URL(path, SITE_URL).href }));
}
