// Server-only authorization helpers (internal, not client-callable server actions)

import { getSessionUser } from '@/lib/session';
import prisma from '@/lib/prisma';

/**
 * Vérifie que l'utilisateur courant est authentifié et a le rôle ADMIN.
 * Lance une erreur si non autorisé — à utiliser dans toutes les server actions admin.
 */
export async function requireAdmin() {
  const sessionUser = await getSessionUser();

  if (!sessionUser) {
    throw new Error('Unauthorized: You must be logged in.');
  }

  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
  });

  if (!user || user.role !== 'ADMIN') {
    throw new Error('Forbidden: Admin access required.');
  }

  return user;
}

/**
 * Vérifie que l'utilisateur courant est authentifié (n'importe quel rôle).
 */
export async function requireAuth() {
  const sessionUser = await getSessionUser();

  if (!sessionUser) {
    throw new Error('Unauthorized: You must be logged in.');
  }

  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
  });

  if (!user) {
    throw new Error('Unauthorized: User not found.');
  }

  return user;
}
