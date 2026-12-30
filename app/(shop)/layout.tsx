import type { ReactNode } from 'react';
import { Shop } from '@/components/shop/shop';
import '@/components/shop/table.css';
import '@/components/shop/menu.css';
import '@/components/shop/slip.css';

/** Every address of the shop is the same table; the address says what is in front of you. */
export default function ShopLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {/* the first look of the table, asked for before the style sheet that shows it has arrived */}
      <link
        rel="preload"
        as="image"
        href="/table/wide.webp"
        media="(orientation: landscape)"
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        href="/table/tall.webp"
        media="(orientation: portrait)"
        fetchPriority="high"
      />
      <Shop>{children}</Shop>
    </>
  );
}
