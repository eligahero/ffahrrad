import prisma from '@/lib/prisma';
import { notFound, permanentRedirect } from 'next/navigation';
import Link from 'next/link';
import ProductPageClient from '@/components/product/ProductPageClient';
import Price from '@/components/Price';
import ProductReviews from '@/components/product/ProductReviews';
import { createClient } from '@/utils/supabase/server';
import { getTranslations } from 'next-intl/server';
import { safeJsonLd } from '@/lib/security';

import { Metadata } from 'next';

import { getCachedProductBySlug, getCachedSettings, getCachedRelatedProducts, getCachedDefaultShippingRate } from '@/lib/cache';
import { getCategoryCanonicalPath, getCachedAllCategories } from '@/lib/categories';
import { SITE_URL } from '@/lib/site';
import Image from "next/image";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  
  const product = await getCachedProductBySlug(slug);
  
  const storeName = process.env.NEXT_PUBLIC_STORE_NAME || "Fahrrad Franke";

  if (!product) {
    return {
      title: `Produkt nicht gefunden - ${storeName}`,
    };
  }

  const plainDescription = (product.shortDescription || product.description || '')
    .replace(/<[^>]*>?/gm, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  const metaDescription = product.metaDescription || plainDescription.substring(0, 158);
  const metaTitle = product.metaTitle ? product.metaTitle : `${product.title} | ${storeName}`;
  const ogImages = (product.images || []).slice(0, 4).map((url: string) => ({ url, alt: product.title }));

  return {
    title: metaTitle,
    description: metaDescription,
    alternates: {
      canonical: `/produto/${product.slug}`,
    },
    openGraph: {
      title: metaTitle,
      description: metaDescription,
      url: `${SITE_URL}/produto/${product.slug}`,
      siteName: storeName,
      locale: 'de_DE',
      type: 'website',
      ...(ogImages.length ? { images: ogImages } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: metaTitle,
      description: metaDescription,
      ...(ogImages.length ? { images: [ogImages[0].url] } : {}),
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  
  const product = await getCachedProductBySlug(slug);

  if (!product) {
    return notFound();
  }

  // SEO Fallback: If URL slug differs from canonical product slug (e.g. without numeric suffix), 301/308 redirect
  if (slug !== product.slug) {
    permanentRedirect(`/produto/${product.slug}`);
  }

  const t = await getTranslations('Product');

  const settingsMap = await getCachedSettings();
  const enableBuyNow = settingsMap.ENABLE_BUY_NOW_BUTTON === 'true';
  const shippingInfo = [
    settingsMap.SHIPPING_INFO_1 || 'Lieferzeit: 3-5 Werktage (Montiert & fahrbereit)',
    settingsMap.SHIPPING_INFO_2 || 'Kostenloser Rückversand innerhalb von 30 Tagen',
    settingsMap.SHIPPING_INFO_3 || 'Fachmännisch montiert und werkstattgeprüft',
    settingsMap.SHIPPING_INFO_4 || 'Sicherer Speditionsversand mit Avisierung',
  ];

  // Related products (same category)
  const categoryIds = (product as any).categories?.map((c: any) => c.id) || [];
  const relatedProducts = await getCachedRelatedProducts(categoryIds, product.id);

  // Lowest shipping rate for DE (cached Anti-CPU/Anti-Egress)
  const lowestShippingRate = await getCachedDefaultShippingRate();

  // Canonical category path for SEO (needs the full category record incl. parentId to build /parent/child)
  const primaryCat = (product as any).categories?.[0];
  const allCategories = primaryCat ? await getCachedAllCategories() : [];
  const primaryCatRecord = primaryCat ? allCategories.find(c => c.id === primaryCat.id) : null;
  const primaryCatPath = primaryCatRecord ? await getCategoryCanonicalPath(primaryCatRecord, allCategories) : null;

  // Check if logged in
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const isLoggedIn = !!user;

  const storeName = process.env.NEXT_PUBLIC_STORE_NAME || 'Fahrrad Franke';

  const reviews = (product as any).reviews || [];
  const avgRating = reviews.length > 0
    ? reviews.reduce((acc: number, curr: any) => acc + curr.rating, 0) / reviews.length
    : 0;

  const variations = Array.isArray((product as any).variations) ? (product as any).variations : [];
  const variationPrices = variations
    .map((v: any) => parseFloat(v.price))
    .filter((p: number) => !isNaN(p) && p > 0);
  const hasMultiplePrices = variationPrices.length > 1 && Math.min(...variationPrices) < Math.max(...variationPrices);
  const priceValidUntil = new Date(new Date().getFullYear() + 1, 11, 31).toISOString().split('T')[0];

  const baseOfferDetails: any = {
    url: `${SITE_URL}/produto/${product.slug}`,
    priceCurrency: 'EUR',
    priceValidUntil,
    itemCondition: 'https://schema.org/NewCondition',
    availability: product.stock && product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    seller: {
      '@type': 'Organization',
      name: storeName
    },
    hasMerchantReturnPolicy: {
      '@type': 'MerchantReturnPolicy',
      applicableCountry: ['DE', 'AT', 'CH'],
      returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
      merchantReturnDays: 30,
      returnMethod: 'https://schema.org/ReturnByMail',
      returnFees: 'https://schema.org/FreeReturn'
    },
    shippingDetails: {
      '@type': 'OfferShippingDetails',
      shippingRate: {
        '@type': 'MonetaryAmount',
        value: lowestShippingRate,
        currency: 'EUR'
      },
      shippingDestination: [
        { '@type': 'DefinedRegion', addressCountry: 'DE' },
        { '@type': 'DefinedRegion', addressCountry: 'AT' },
        { '@type': 'DefinedRegion', addressCountry: 'CH' }
      ],
      deliveryTime: {
        '@type': 'ShippingDeliveryTime',
        handlingTime: {
          '@type': 'QuantitativeValue',
          minValue: 0,
          maxValue: 1,
          unitCode: 'd'
        },
        transitTime: {
          '@type': 'QuantitativeValue',
          minValue: 3,
          maxValue: 5,
          unitCode: 'd'
        }
      }
    }
  };

  if (product.compareAtPrice && product.compareAtPrice > product.price) {
    baseOfferDetails.priceSpecification = [
      {
        '@type': 'UnitPriceSpecification',
        priceType: 'https://schema.org/StrikethroughPrice',
        price: Number(product.compareAtPrice).toFixed(2),
        priceCurrency: 'EUR',
      },
    ];
  }

  const schemaOffers = hasMultiplePrices
    ? {
        '@type': 'AggregateOffer',
        lowPrice: Math.min(...variationPrices).toFixed(2),
        highPrice: Math.max(...variationPrices).toFixed(2),
        offerCount: variationPrices.length,
        ...baseOfferDetails,
      }
    : {
        '@type': 'Offer',
        price: Number(product.price).toFixed(2),
        ...baseOfferDetails,
      };

  const schemaJson: any = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    image: product.images || [],
    description: ((product.shortDescription || product.description || '').replace(/<[^>]*>?/gm, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim().substring(0, 500)) || undefined,
    sku: (product as any).sku || product.id.split('-')[0].toUpperCase(),
    ...((product as any).mpn ? { mpn: (product as any).mpn } : {}),
    url: `${SITE_URL}/produto/${product.slug}`,
    offers: schemaOffers,
  };

  if (reviews.length > 0) {
    schemaJson.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: avgRating.toFixed(1),
      reviewCount: reviews.length,
    };
    schemaJson.review = reviews.map((r: any) => ({
      '@type': 'Review',
      reviewRating: {
        '@type': 'Rating',
        ratingValue: r.rating,
      },
      author: {
        '@type': 'Person',
        name: r.reviewerName || 'Kunde',
      },
      reviewBody: r.comment || '',
      datePublished: r.createdAt ? new Date(r.createdAt).toISOString().split('T')[0] : undefined,
    }));
  }

  if ((product as any).brand) {
    schemaJson.brand = {
      '@type': 'Brand',
      name: (product as any).brand.name
    };
  }

  if ((product as any).gtin) {
    schemaJson.gtin = (product as any).gtin;
  }

  return (
    <div className="min-h-screen bg-white font-sans text-gray-900 flex flex-col">
      <main className="flex-grow pb-28 lg:pb-20">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJsonLd(schemaJson)
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJsonLd({
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                {
                  '@type': 'ListItem',
                  position: 1,
                  name: 'Startseite',
                  item: SITE_URL,
                },
                ...(primaryCat ? [{
                  '@type': 'ListItem',
                  position: 2,
                  name: primaryCat.name,
                  item: `${SITE_URL}${primaryCatPath || `/product-category/${primaryCat.slug || primaryCat.id}`}`,
                }] : []),
                {
                  '@type': 'ListItem',
                  position: primaryCat ? 3 : 2,
                  name: product.title,
                  item: `${SITE_URL}/produto/${product.slug}`,
                },
              ],
            })
          }}
        />

        {/* Breadcrumb Navigation */}
        <div className="bg-gray-50 border-b border-gray-200 mb-4 sm:mb-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-3.5 text-xs sm:text-sm text-gray-500 flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <Link href="/" className="hover:text-[#F28611] transition">{t('home')}</Link>
            <span className="text-gray-300">/</span>
            {primaryCat ? (
              <Link 
                href={primaryCatPath || `/product-category/${primaryCat.slug || primaryCat.id}`}
                className="hover:text-[#F28611] transition"
              >
                {primaryCat.name}
              </Link>
            ) : (
              <span>{t('category')}</span>
            )}
            <span className="text-gray-300">/</span>
            <span className="text-gray-900 font-medium truncate max-w-[200px] sm:max-w-none">{product.title}</span>
          </div>
        </div>

        {/* Main Product Container */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 sm:py-6">
          <div id="cart-notification-portal"></div>
          
          {/* Main Hero (Title + Gallery + Buy Box Card) */}
          <ProductPageClient
            product={product as any}
            enableBuyNow={enableBuyNow}
            storeName={storeName}
            shippingInfo={shippingInfo}
            contactSlug={settingsMap.CONTACT_SLUG || 'contact'}
            translations={{
              sku: t('sku'),
              categories: t('categories'),
              tags: t('tags'),
              sold: t('sold'),
              customer_reviews: t('customer_reviews', { count: (product as any).reviews?.length || 0 }),
              uncategorized: t('uncategorized'),
              brand: t('brand')
            }}
          />

          {/* Description & Technical Specifications & Reviews Tabs */}
          <ProductReviews 
            productId={product.id}
            productTitle={product.title}
            reviews={(product as any).reviews || []}
            description={product.description}
            isLoggedIn={isLoggedIn}
          />

          {/* Related Products Section */}
          <div className="mt-16 sm:mt-24">
            <div className="border-b border-gray-200 pb-4 mb-8 flex items-center justify-between">
              <h2 className="text-xl sm:text-2xl font-black text-[#0B131E] tracking-tight">{t('related_products')}</h2>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.length > 0 ? (
                relatedProducts.map(rp => (
                  <Link 
                    href={`/produto/${rp.slug}`} 
                    key={rp.id} 
                    className="group border border-gray-200 rounded-2xl p-4 bg-white hover:shadow-lg transition-all duration-300 flex flex-col hover:border-gray-300"
                  >
                    <div className="relative h-48 w-full flex items-center justify-center mb-4 bg-gray-50/50 rounded-xl overflow-hidden">
                      {rp.images && rp.images[0] ? (
                        <Image 
                          width={400} 
                          height={400} 
                          src={rp.images[0]} 
                          alt={rp.title} 
                          title={rp.title} 
                          className="max-h-full max-w-full object-contain group-hover:scale-105 transition duration-500" 
                        />
                      ) : (
                        <div className="text-5xl text-gray-300">🚲</div>
                      )}
                    </div>
                    <div className="mt-auto flex flex-col">
                      <p className="text-[11px] text-[#0284C7] font-bold uppercase tracking-wider mb-1">
                        {rp.categories && rp.categories.length > 0 ? rp.categories[0].name : t('general')}
                      </p>
                      <h3 className="text-sm font-semibold text-gray-900 line-clamp-2 mb-2 group-hover:text-[#F28611] transition leading-snug">
                        {rp.title}
                      </h3>
                      <Price amount={rp.price} className="font-extrabold text-gray-900 text-base" />
                    </div>
                  </Link>
                ))
              ) : (
                <p className="text-gray-500 text-sm">{t('no_related_products')}</p>
              )}
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
