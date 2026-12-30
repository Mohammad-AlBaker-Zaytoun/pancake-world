import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV === 'development';

// Next.js puts small inline scripts in every page. A nonce would allow them one by one, but it also
// forces every page to be rendered per request, so inline scripts stay allowed and other sites do not.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${isDev ? ' ws:' : ''}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'"
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' }
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  async redirects() {
    // Addresses of the previous site. A collection that never existed is not listed, so it is a 404.
    return [
      { source: '/products', destination: '/', permanent: true },
      { source: '/:base(products|collection)/pancakes', destination: '/', permanent: true },
      {
        source: '/products/:taste(sweet|fruity|nutty|savoury)',
        destination: '/?taste=:taste',
        permanent: true
      },
      { source: '/contact', destination: '/about', permanent: true },
      { source: '/password', destination: '/', permanent: true }
    ];
  }
};

export default nextConfig;
