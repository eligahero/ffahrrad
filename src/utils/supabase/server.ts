import { clearSessionCookie, getSessionUser } from '@/lib/session';

/**
 * Neon-native session compatibility adapter.
 * Replaces the legacy Supabase SSR client with zero external network calls,
 * reading the signed HttpOnly JWT session cookie directly.
 */
export async function createClient() {
  return {
    auth: {
      async getUser() {
        const user = await getSessionUser();
        if (!user) {
          return { data: { user: null }, error: null };
        }
        return {
          data: {
            user: {
              id: user.id,
              email: user.email,
              user_metadata: {
                username: user.name || '',
                displayName: user.name || '',
                firstName: (user.name || '').split(' ')[0] || '',
                lastName: (user.name || '').split(' ').slice(1).join(' ') || '',
              },
            },
          },
          error: null,
        };
      },
      async signOut(_options?: { scope?: string }) {
        await clearSessionCookie();
        return { error: null };
      },
    },
  };
}
