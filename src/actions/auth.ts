'use server';

import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { clearSessionCookie, getSessionUser, setSessionCookie } from '@/lib/session';

const BCRYPT_ROUNDS = 12;

export async function loginUser(formData: FormData) {
  const ip = await getClientIp();
  const rl = await checkRateLimit(`login_${ip}`, 5, 300); // 5 attempts per 5 mins
  if (!rl.success) {
    return { error: 'Trop de tentatives de connexion. Veuillez patienter 5 minutes.' };
  }

  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');

  if (!email || !password) {
    return { error: "L'email et le mot de passe sont requis." };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash) {
    return { error: 'Identifiants incorrects.' };
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    return { error: 'Identifiants incorrects.' };
  }

  await setSessionCookie({
    id: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  });

  revalidatePath('/', 'layout');
  return { success: true, message: undefined as string | undefined };
}

export async function registerUser(formData: FormData) {
  const ip = await getClientIp();
  const rl = await checkRateLimit(`register_${ip}`, 5, 1800); // 5 registrations per 30 mins
  if (!rl.success) {
    return { error: 'Trop de tentatives d’inscription. Veuillez patienter plus tard.' };
  }

  const username = String(formData.get('username') || '').trim();
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');

  if (!email || !password || !username) {
    return { error: 'Tous les champs sont requis.' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email) || email.length > 254) {
    return { error: 'Adresse e-mail invalide.' };
  }

  if (password.length < 8) {
    return { error: 'Le mot de passe doit comporter au moins 8 caractères.' };
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser && existingUser.passwordHash) {
    return { error: 'Un compte existe déjà avec cette adresse e-mail ou les données sont invalides.' };
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const user = existingUser
    ? // Guest customer record exists without password: upgrade it safely into a registered account
      await prisma.user.update({
        where: { id: existingUser.id },
        data: { passwordHash, name: existingUser.name || username },
      })
    : await prisma.user.create({
        data: {
          email,
          name: username,
          passwordHash,
          role: 'CUSTOMER',
        },
      });

  await setSessionCookie({
    id: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  });

  revalidatePath('/', 'layout');
  return { success: true, message: undefined as string | undefined };
}

export async function logoutUser() {
  await clearSessionCookie();
  revalidatePath('/', 'layout');
  return { success: true, message: undefined as string | undefined };
}

export async function setupAdmin(formData: FormData) {
  const ip = await getClientIp();
  const rl = await checkRateLimit(`setup_admin_${ip}`, 3, 3600); // 3 attempts per hour
  if (!rl.success) {
    return { error: 'Trop de tentatives de configuration. Accès restreint.' };
  }

  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');

  if (!email || !password) {
    return { error: 'Tous les champs sont requis.' };
  }

  if (password.length < 12) {
    return { error: 'Le mot de passe administrateur doit comporter au moins 12 caractères.' };
  }

  const adminCount = await prisma.user.count({ where: { role: 'ADMIN' } });
  if (adminCount > 0) {
    return { error: "Un administrateur existe déjà. L'initialisation est verrouillée." };
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const adminUser = await prisma.user.upsert({
    where: { email },
    update: { role: 'ADMIN', passwordHash, name: 'Admin' },
    create: {
      email,
      name: 'Admin',
      passwordHash,
      role: 'ADMIN',
    },
  });

  await setSessionCookie({
    id: adminUser.id,
    email: adminUser.email,
    role: 'ADMIN',
    name: adminUser.name,
  });

  revalidatePath('/', 'layout');
  return { success: true, message: undefined as string | undefined };
}

export async function loginAdmin(formData: FormData) {
  const ip = await getClientIp();
  const rl = await checkRateLimit(`login_admin_${ip}`, 5, 900); // 5 attempts per 15 mins
  if (!rl.success) {
    return { error: 'Trop de tentatives de connexion administrateur. Accès temporairement suspendu.' };
  }

  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');

  if (!email || !password) {
    return { error: "L'email et le mot de passe sont requis." };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash) {
    return { error: 'Identifiants incorrects.' };
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    return { error: 'Identifiants incorrects.' };
  }

  if (user.role !== 'ADMIN') {
    await clearSessionCookie();
    return { error: 'Accès refusé. Vous n’êtes pas administrateur.' };
  }

  await setSessionCookie({
    id: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  });

  revalidatePath('/admin', 'layout');
  return { success: true };
}

export async function getUserRole() {
  try {
    const sessionUser = await getSessionUser();
    if (sessionUser) {
      const dbUser = await prisma.user.findUnique({
        where: { id: sessionUser.id },
        select: { role: true },
      });
      if (dbUser) return dbUser.role;
    }
  } catch (e) {
    console.error('Error fetching user role', e);
  }
  return null;
}
