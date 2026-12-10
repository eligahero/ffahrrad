// Canonical public origin of the storefront (no trailing slash).
// Must be set via NEXT_PUBLIC_SITE_URL in the hosting environment (Vercel → Settings → Environment Variables).
const rawSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_BASE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
  'https://ffahrrad.vercel.app';

export const SITE_URL = rawSiteUrl.replace(/\/+$/, '');
