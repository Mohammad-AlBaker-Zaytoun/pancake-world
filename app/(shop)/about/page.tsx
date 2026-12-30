import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About the shop',
  description:
    'The story, the chef and where to find Pancake Paradise. A demo shop: nothing is sent or charged.',
  alternates: { canonical: '/about' }
};

/** The card is part of the layout. */
export default function AboutPage() {
  return null;
}
