import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import { setScale, TABLE_SIZES } from '@/table/screen';
import './globals.css';

const sign = localFont({
  src: '../components/fonts/DarumadropOne.woff2',
  variable: '--font-sign',
  weight: '400'
});
const hand = localFont({
  src: '../components/fonts/ShantellSans.woff2',
  variable: '--font-hand',
  weight: '300 800'
});

const title = `${SITE_NAME}, a hand-drawn breakfast table`;
const description =
  'Pull a plate of pancakes close, pour the syrup yourself and put it on your tray. A demo shop: nothing is sent and nothing is charged.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: `%s | ${SITE_NAME}` },
  description,
  openGraph: { type: 'website', siteName: SITE_NAME, title, description, images: ['/share/table.jpg'] },
  twitter: { card: 'summary_large_image' }
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#a5d0e4'
};

/** Runs before the first paint, so labels and links are in place before the rest of the code arrives. */
const boot = `(${setScale})(document.documentElement, ${JSON.stringify(TABLE_SIZES)})`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${sign.variable} ${hand.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        {children}
      </body>
    </html>
  );
}
