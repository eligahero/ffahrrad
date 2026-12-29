'use server';

import prisma from '@/lib/prisma';
import { revalidatePath, updateTag } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { getSessionUser } from '@/lib/session';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// --- Client & Guest Actions ---

export async function submitReview(
  productId: string,
  rating: number,
  comment: string,
  guestName?: string,
  guestEmail?: string
) {
  const ip = await getClientIp();
  const rl = await checkRateLimit(`review_${ip}`, 5, 3600); // max 5 reviews per hour per IP
  if (!rl.success) {
    return { error: 'Zu viele Bewertungen in kurzer Zeit. Bitte versuchen Sie es später erneut.' };
  }

  const sessionUser = await getSessionUser();

  if (!productId || !UUID_REGEX.test(productId)) {
    return { error: 'Ungültige Produkt-ID.' };
  }

  const intRating = Number(rating);
  if (!Number.isInteger(intRating) || intRating < 1 || intRating > 5) {
    return { error: 'Die Bewertung muss zwischen 1 und 5 Sternen liegen.' };
  }

  const cleanComment = String(comment || '').trim();
  if (cleanComment.length < 3 || cleanComment.length > 2000) {
    return { error: 'Ihre Bewertung muss zwischen 3 und 2000 Zeichen lang sein.' };
  }

  let reviewerName = String(guestName || '').trim().slice(0, 80);
  let reviewerEmail = String(guestEmail || '').trim().toLowerCase().slice(0, 254);

  if (sessionUser) {
    if (!reviewerName) {
      reviewerName = sessionUser.name || (sessionUser.email ? sessionUser.email.split('@')[0] : 'Kunde');
    }
    if (!reviewerEmail) {
      reviewerEmail = sessionUser.email;
    }
  } else {
    if (reviewerName.length < 2) {
      return { error: 'Bitte geben Sie Ihren Namen an.' };
    }
    if (!reviewerEmail || !EMAIL_REGEX.test(reviewerEmail)) {
      return { error: 'Bitte geben Sie eine gültige E-Mail-Adresse an.' };
    }
  }

  // Check product existence
  const product = await prisma.product.findUnique({
    where: { id: productId, isDeleted: false },
    select: { id: true, slug: true, title: true },
  });
  if (!product) {
    return { error: 'Produkt nicht gefunden.' };
  }

  // Prevent duplicate submission on the same product within 1 hour
  const recentReview = await prisma.review.findFirst({
    where: {
      productId,
      ...(sessionUser ? { userId: sessionUser.id } : { reviewerEmail }),
      createdAt: { gte: new Date(Date.now() - 3600_000) },
    },
  });
  if (recentReview) {
    return { error: 'Sie haben für dieses Produkt kürzlich bereits eine Bewertung eingereicht.' };
  }

  try {
    await prisma.review.create({
      data: {
        productId,
        userId: sessionUser?.id ?? null,
        reviewerName,
        reviewerEmail,
        rating: intRating,
        comment: cleanComment,
        isApproved: false, // ALWAYS requires admin validation before publication
      },
    });

    // Notify Admin dashboard so moderation is immediate
    await prisma.notification
      .create({
        data: {
          isAdmin: true,
          type: 'SYSTEM',
          message: `Neue Kundenbewertung (${intRating}★) von ${reviewerName} für „${product.title}“ wartet auf Freigabe.`,
          link: '/admin/reviews',
        },
      })
      .catch(() => {});

    revalidatePath('/admin/reviews');
    revalidatePath(`/account/reviews`);

    return {
      success: true,
      message: 'Vielen Dank! Ihre Bewertung wurde eingereicht und wird nach Prüfung durch unser Team veröffentlicht.',
    };
  } catch (error) {
    console.error("Erreur lors de l'ajout de l'avis:", error);
    return { error: 'Beim Speichern Ihrer Bewertung ist ein Fehler aufgetreten.' };
  }
}

// --- Admin Actions ---

export async function toggleReviewApproval(reviewId: string, isApproved: boolean) {
  await requireAdmin();
  if (!reviewId || !UUID_REGEX.test(reviewId)) return;

  await prisma.review.update({
    where: { id: reviewId },
    data: { isApproved: Boolean(isApproved) },
  });

  revalidatePath('/admin/reviews');
  revalidatePath(`/produto/[slug]`, 'page');
  revalidatePath(`/product/[slug]`, 'page');
  updateTag('products');
}

export async function updateReview(reviewId: string, rating: number, comment: string, createdAtStr: string) {
  await requireAdmin();
  if (!reviewId || !UUID_REGEX.test(reviewId)) return;

  const intRating = Math.min(Math.max(1, Math.round(Number(rating) || 5)), 5);

  await prisma.review.update({
    where: { id: reviewId },
    data: {
      rating: intRating,
      comment: String(comment || '').trim().slice(0, 5000),
      createdAt: new Date(createdAtStr),
    },
  });

  revalidatePath('/admin/reviews');
  revalidatePath(`/produto/[slug]`, 'page');
  revalidatePath(`/product/[slug]`, 'page');
  updateTag('products');
}

export async function deleteReview(reviewId: string) {
  await requireAdmin();
  if (!reviewId || !UUID_REGEX.test(reviewId)) return;

  await prisma.review.delete({
    where: { id: reviewId },
  });

  revalidatePath('/admin/reviews');
  revalidatePath(`/produto/[slug]`, 'page');
  revalidatePath(`/product/[slug]`, 'page');
  updateTag('products');
}
