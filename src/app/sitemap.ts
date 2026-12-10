import { MetadataRoute } from 'next';
import prisma from '@/lib/prisma';
import { getContactSettings } from '@/actions/contactSettings';
import { SITE_URL } from '@/lib/site';
import { getCategoryCanonicalPath, getCachedAllCategories } from '@/lib/categories';
import { getCachedProductCounts } from '@/lib/cache';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_URL;
  const [contactSettings, productCounts, products, articles, categories, pages] = await Promise.all([
    getContactSettings(),
    getCachedProductCounts(),
    prisma.product.findMany({
      where: { isDeleted: false },
      select: { slug: true, updatedAt: true, images: true },
    }),
    prisma.article.findMany({
      where: { isPublished: true },
      select: { slug: true, updatedAt: true, image: true },
    }),
    getCachedAllCategories(),
    prisma.page.findMany({
      where: { isPublished: true },
      select: { slug: true, updatedAt: true },
    }),
  ]);

  const latestProductDate = products.reduce<Date | undefined>(
    (latest, p) => (!latest || p.updatedAt > latest ? p.updatedAt : latest),
    undefined
  );

  // 1. Static core pages (only include /sale, /new, /hot when they actually have products)
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: latestProductDate,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/shop`,
      lastModified: latestProductDate,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: articles[0]?.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/${contactSettings.slug}`,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    ...(productCounts.saleCount > 0
      ? [{ url: `${baseUrl}/sale`, lastModified: latestProductDate, changeFrequency: 'weekly' as const, priority: 0.8 }]
      : []),
    ...(productCounts.newCount > 0
      ? [{ url: `${baseUrl}/new`, lastModified: latestProductDate, changeFrequency: 'weekly' as const, priority: 0.8 }]
      : []),
    ...(productCounts.hotCount > 0
      ? [{ url: `${baseUrl}/hot`, lastModified: latestProductDate, changeFrequency: 'weekly' as const, priority: 0.8 }]
      : []),
  ];

  // 2. Dynamic product pages (with product images for Google Images indexing)
  const productPages: MetadataRoute.Sitemap = products.map((product) => {
    const validImages = (product.images || [])
      .filter((img): img is string => typeof img === 'string' && img.startsWith('http'))
      .slice(0, 5);
    return {
      url: `${baseUrl}/produto/${product.slug}`,
      lastModified: product.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.8,
      ...(validImages.length > 0 ? { images: validImages } : {}),
    };
  });

  // 3. Published blog articles
  const articlePages: MetadataRoute.Sitemap = articles.map((article) => ({
    url: `${baseUrl}/blog/${article.slug}`,
    lastModified: article.updatedAt,
    changeFrequency: 'weekly',
    priority: 0.7,
    ...(article.image && article.image.startsWith('http') ? { images: [article.image] } : {}),
  }));

  // 4. Dynamic categories (clean hierarchical root paths)
  const categoryPages: MetadataRoute.Sitemap = await Promise.all(
    categories
      .filter((c) => c.slug)
      .map(async (category) => ({
        url: `${baseUrl}${await getCategoryCanonicalPath(category, categories)}`,
        changeFrequency: 'weekly' as const,
        priority: 0.6,
      }))
  );

  // 5. Published CMS pages only (drafts excluded)
  const cmsPages: MetadataRoute.Sitemap = pages.map((page) => ({
    url: `${baseUrl}/${page.slug}`,
    lastModified: page.updatedAt,
    changeFrequency: 'monthly',
    priority: 0.5,
  }));

  return [...staticPages, ...productPages, ...articlePages, ...categoryPages, ...cmsPages];
}
