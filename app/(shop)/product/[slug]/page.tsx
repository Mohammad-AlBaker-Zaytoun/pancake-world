import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DISHES, findDish } from '@/lib/menu';
import { SITE_NAME } from '@/lib/site';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => DISHES.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const dish = findDish((await params).slug);
  if (!dish) notFound();
  const description = `${dish.text} Pour the ${dish.syrup.toLowerCase()} yourself. A demo shop: nothing is sent or charged.`;
  const address = `/product/${dish.slug}`;
  return {
    title: dish.name,
    description,
    alternates: { canonical: address },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      title: dish.name,
      description,
      url: address,
      images: [`/share/${dish.slug}.jpg`]
    }
  };
}

/** The plate and its slip are part of the layout. */
export default function PlatePage() {
  return null;
}
