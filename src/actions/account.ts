'use server';

import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/prisma';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { getSessionUser, setSessionCookie } from '@/lib/session';

export async function updateAccountDetails(formData: FormData) {
  const ip = await getClientIp();
  const rl = await checkRateLimit(`account_update_${ip}`, 10, 600);
  if (!rl.success) {
    return { error: 'Trop de requêtes. Veuillez patienter un instant.' };
  }

  const firstName = String(formData.get('firstName') || '').trim().slice(0, 100);
  const lastName = String(formData.get('lastName') || '').trim().slice(0, 100);
  const displayName = String(formData.get('displayName') || '').trim().slice(0, 100);
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const newPassword = String(formData.get('newPassword') || '');
  const confirmPassword = String(formData.get('confirmPassword') || '');

  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return { error: 'You must be logged in.' };
  }

  const dataToUpdate: { name?: string; email?: string; passwordHash?: string } = {};

  const fullName = displayName || [firstName, lastName].filter(Boolean).join(' ').trim();
  if (fullName) {
    dataToUpdate.name = fullName;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (email && email !== sessionUser.email) {
    if (!emailRegex.test(email) || email.length > 254) {
      return { error: 'Adresse e-mail invalide.' };
    }
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing && existing.id !== sessionUser.id) {
      return { error: 'Cette adresse e-mail est déjà utilisée.' };
    }
    dataToUpdate.email = email;
  }

  if (newPassword || confirmPassword) {
    if (newPassword !== confirmPassword) {
      return { error: 'Les nouveaux mots de passe ne correspondent pas.' };
    }
    if (!newPassword || newPassword.length < 8) {
      return { error: 'Password must be at least 8 characters long.' };
    }
    dataToUpdate.passwordHash = await bcrypt.hash(newPassword, 12);
  }

  try {
    const updated = await prisma.user.update({
      where: { id: sessionUser.id },
      data: dataToUpdate,
    });

    await setSessionCookie({
      id: updated.id,
      email: updated.email,
      role: updated.role,
      name: updated.name,
    });
  } catch (e) {
    console.error('[Account] Error updating user in Neon DB:', e);
    return { error: 'Erreur lors de la mise à jour du compte. Veuillez vérifier vos informations.' };
  }

  revalidatePath('/account/details');
  return { success: true, message: 'Account details updated successfully.' };
}
