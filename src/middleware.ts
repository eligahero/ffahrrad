import { type NextRequest, NextResponse } from 'next/server'
import { updateSession } from '@/utils/supabase/middleware'
import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

// Initialize Redis and Ratelimit if env vars are present
const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

let ratelimit: Ratelimit | null = null;
if (redisUrl && redisToken) {
  ratelimit = new Ratelimit({
    redis: new Redis({ url: redisUrl, token: redisToken }),
    limiter: Ratelimit.slidingWindow(30, '10 s'), // 30 max requests per 10 seconds per IP
    analytics: false,
  });
}

// Strict fail-open timeout so an unreachable/paused Upstash instance NEVER causes a 504 timeout
const RATELIMIT_TIMEOUT_MS = 1500;

// Legitimate search engine & AI search crawlers that must never receive HTTP 429 during indexing
const SEARCH_BOT_UA = /googlebot|bingbot|applebot|duckduckbot|oai-searchbot|perplexitybot|chatgpt-user/i;

export async function middleware(request: NextRequest) {
  const isPrefetch =
    request.headers.get('purpose') === 'prefetch' ||
    request.headers.get('x-middleware-prefetch') === '1';
  const pathname = request.nextUrl.pathname;
  const isAdminRoute = pathname.startsWith('/admin');
  const userAgent = request.headers.get('user-agent') || '';
  const isSearchBot = SEARCH_BOT_UA.test(userAgent);

  // 1. Rate Limiting Check (fail-open with 1.5s timeout so middleware never hangs)
  if (ratelimit && !isAdminRoute && !isPrefetch && !isSearchBot) {
    try {
      const forwardedFor = request.headers.get('x-forwarded-for');
      const ip = forwardedFor ? forwardedFor.split(',')[0].trim() : (request as any).ip ?? '127.0.0.1';

      const result = await Promise.race([
        ratelimit.limit(`ratelimit_${ip}`),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), RATELIMIT_TIMEOUT_MS)),
      ]);

      if (result && !result.success) {
        const { limit, reset, remaining } = result;
        const retryAfter = Math.max(1, Math.ceil((reset - Date.now()) / 1000)).toString();
        const isRSC = request.headers.get('rsc') === '1' || request.nextUrl.searchParams.has('_rsc');
        if (isRSC || request.headers.get('accept')?.includes('application/json')) {
          return NextResponse.json(
            { error: 'Too Many Requests', retryAfter: Number(retryAfter) },
            {
              status: 429,
              headers: {
                'X-RateLimit-Limit': limit.toString(),
                'X-RateLimit-Remaining': remaining.toString(),
                'X-RateLimit-Reset': reset.toString(),
                'Retry-After': retryAfter,
              },
            }
          );
        }

        return new NextResponse(
          `<!DOCTYPE html><html><head><title>429 Too Many Requests</title><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="font-family: system-ui; text-align: center; padding: 2rem; background: #f9fafb;"><h1 style="color: #ef4444;">Access temporarily blocked</h1><p>You have sent too many requests in a short time.</p><p>For security reasons, please wait a few seconds before trying again.</p></body></html>`,
          {
            status: 429,
            headers: {
              'Content-Type': 'text/html; charset=utf-8',
              'X-RateLimit-Limit': limit.toString(),
              'X-RateLimit-Remaining': remaining.toString(),
              'X-RateLimit-Reset': reset.toString(),
              'Retry-After': retryAfter,
            },
          }
        );
      }
    } catch (err) {
      // Fail open if Upstash Redis is paused/unreachable
      console.warn('[middleware] Ratelimit check skipped due to error:', err);
    }
  }

  // 2. Update Supabase session only when needed (authenticated users or protected routes)
  const hasSupabaseCookie = request.cookies.getAll().some((c) => c.name.startsWith('sb-'));
  const needsAuthMiddleware =
    hasSupabaseCookie ||
    isAdminRoute ||
    pathname.startsWith('/account') ||
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/login');

  const response = needsAuthMiddleware
    ? await updateSession(request)
    : NextResponse.next({ request });

  // 3. Protect /account for unauthenticated visitors
  const url = request.nextUrl.clone();
  if (url.pathname.startsWith('/account')) {
    const hasSession = request.cookies
      .getAll()
      .some((c) => c.name.startsWith('sb-') && c.name.endsWith('-auth-token'));

    if (!hasSession) {
      url.pathname = '/login';
      return Response.redirect(url);
    }
  }

  // Set x-pathname to be used by i18n
  response.headers.set('x-pathname', url.pathname);

  return response;
}

export const config = {
  matcher: [
    /*
     * Exclude static assets, Next internals, sitemap, robots, RSS and public media files
     */
    '/((?!_next/static|_next/image|favicon.ico|robots\\.txt|sitemap\\.xml|rss\\.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp3|woff2?)$).*)',
  ],
}
