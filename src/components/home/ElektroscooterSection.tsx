'use client';

import React, { useState, useRef, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCartStore } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';
import Price from '@/components/Price';

export interface ScooterProductItem {
  id: string;
  title: string;
  slug: string;
  price: number;
  compareAtPrice?: number | null;
  images: string[];
  discountLabel?: string | null;
  brandName?: string;
  categoryName?: string;
}

export interface ElektroscooterSectionConfig {
  eyebrow?: string;
  title?: string;
  brands?: string[] | string;
}

interface ElektroscooterSectionProps {
  products: ScooterProductItem[];
  config?: ElektroscooterSectionConfig;
}

const DEFAULT_BRANDS = ['SEGWAY', 'XIAOMI'];

function parseConfiguredBrands(raw?: string[] | string): string[] {
  if (Array.isArray(raw)) {
    const cleaned = raw.map((b) => String(b).trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : DEFAULT_BRANDS;
  }
  if (typeof raw === 'string' && raw.trim().length > 0) {
    const cleaned = raw
      .split(/[,;\n]+/)
      .map((b) => b.trim())
      .filter(Boolean);
    return cleaned.length > 0 ? cleaned : DEFAULT_BRANDS;
  }
  return DEFAULT_BRANDS;
}

function productMatchesBrand(p: ScooterProductItem, brand: string): boolean {
  const target = brand.trim().toLowerCase();
  if (!target) return true;
  const brandField = (p.brandName || '').toLowerCase();
  const titleField = (p.title || '').toLowerCase();
  const slugField = (p.slug || '').toLowerCase();

  // Match Segway / Ninebot seamlessly
  if (target === 'segway' || target === 'ninebot' || target === 'segway-ninebot') {
    return (
      brandField.includes('segway') ||
      brandField.includes('ninebot') ||
      titleField.includes('segway') ||
      titleField.includes('ninebot')
    );
  }

  return (
    brandField.includes(target) ||
    titleField.includes(target) ||
    slugField.includes(target)
  );
}

export default function ElektroscooterSection({
  products,
  config,
}: ElektroscooterSectionProps) {
  const [activeBrand, setActiveBrand] = useState<string>('ALL');
  const sliderRef = useRef<HTMLDivElement>(null);
  const cartStore = useCartStore();
  const wishlistStore = useWishlistStore();

  const configuredBrands = useMemo(
    () => parseConfiguredBrands(config?.brands),
    [config?.brands]
  );

  const displayedProducts = useMemo(() => {
    if (activeBrand === 'ALL') {
      return products.slice(0, 8);
    }
    return products.filter((p) => productMatchesBrand(p, activeBrand));
  }, [products, activeBrand]);

  const useSlider = activeBrand !== 'ALL' && displayedProducts.length > 4;

  const scrollSlider = (direction: 'left' | 'right') => {
    if (!sliderRef.current) return;
    const scrollAmount = sliderRef.current.clientWidth * 0.8;
    sliderRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  const handleQuickAdd = (e: React.MouseEvent, product: ScooterProductItem) => {
    e.preventDefault();
    e.stopPropagation();
    cartStore.addItem({
      id: product.id,
      productId: product.id,
      title: product.title,
      price: product.price,
      image: product.images?.[0] || '',
      quantity: 1,
    });
    cartStore.setIsOpen(true);
  };

  const handleToggleWishlist = (e: React.MouseEvent, productId: string) => {
    e.preventDefault();
    e.stopPropagation();
    wishlistStore.toggleItem(productId);
  };

  if (!products || products.length === 0) return null;

  const eyebrow = config?.eyebrow || 'E-MOBILITÄT & URBAN';
  const title = config?.title || 'Elektroscooter nach Marken';

  const renderCard = (product: ScooterProductItem) => {
    const isWishlisted = wishlistStore.hasItem(product.id);
    const hasDiscount =
      product.compareAtPrice && product.compareAtPrice > product.price;
    const badgeText =
      product.discountLabel ||
      (hasDiscount
        ? `-${Math.round(((product.compareAtPrice! - product.price) / product.compareAtPrice!) * 100)}%`
        : 'E-SCOOTER');

    return (
      <div
        key={product.id}
        className={`group bg-white rounded-2xl border border-stone-200/90 hover:border-[#F28611]/60 hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden ${
          useSlider ? 'w-[270px] sm:w-[290px] shrink-0 snap-start' : ''
        }`}
      >
        {/* Top Image Area */}
        <div className="relative p-4 pb-2">
          <span className="absolute top-3.5 left-3.5 z-10 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#0F1B2A] text-[#F59E0B] shadow-xs">
            {badgeText}
          </span>
          <button
            type="button"
            onClick={(e) => handleToggleWishlist(e, product.id)}
            aria-label="Zur Wunschliste hinzufügen"
            className={`absolute top-3 right-3 z-10 w-8 h-8 rounded-full border flex items-center justify-center transition cursor-pointer ${
              isWishlisted
                ? 'bg-red-50 border-red-200 text-red-500'
                : 'bg-white/90 border-stone-200 text-stone-400 hover:text-red-500 hover:border-red-200'
            }`}
          >
            <svg
              className="w-4 h-4"
              fill={isWishlisted ? 'currentColor' : 'none'}
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
              />
            </svg>
          </button>

          <Link
            href={`/produto/${product.slug}`}
            className="block relative h-44 sm:h-48 w-full bg-stone-50/70 rounded-xl overflow-hidden flex items-center justify-center p-3"
          >
            {product.images?.[0] ? (
              <Image
                src={product.images[0]}
                alt={product.title}
                width={360}
                height={360}
                className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              <span className="text-4xl">🛴</span>
            )}
          </Link>
        </div>

        {/* Info & Price */}
        <div className="px-4 pb-4 pt-2 flex flex-col flex-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-1">
            {product.brandName || 'ELEKTROSCOOTER'}
          </span>
          <Link href={`/produto/${product.slug}`} className="mb-3 flex-1">
            <h3 className="text-sm font-extrabold text-[#0B131E] group-hover:text-[#F28611] transition-colors line-clamp-2 leading-snug">
              {product.title}
            </h3>
          </Link>

          <div className="flex items-end justify-between gap-2 pt-2 border-t border-stone-100 mt-auto">
            <div className="flex flex-col">
              <Price
                amount={product.price}
                className="text-base sm:text-lg font-black text-[#0B131E] leading-tight"
              />
              {hasDiscount && (
                <Price
                  amount={product.compareAtPrice!}
                  className="text-[11px] text-stone-400 line-through"
                />
              )}
            </div>
            <button
              type="button"
              onClick={(e) => handleQuickAdd(e, product)}
              className="px-3.5 py-2 rounded-xl bg-[#F28611] hover:bg-[#D97706] active:scale-95 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer shrink-0"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.2}
                  d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                />
              </svg>
              <span>Kaufen</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section className="py-12 sm:py-16 bg-stone-50 border-t border-stone-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-[#F28611] font-extrabold text-xs uppercase tracking-widest block mb-1">
              {eyebrow}
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#0B131E] tracking-tight">
              {title}
            </h2>
          </div>

          {useSlider && (
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollSlider('left')}
                aria-label="Zurück"
                className="w-10 h-10 rounded-full border border-stone-200 bg-white hover:border-[#F28611] hover:text-[#F28611] flex items-center justify-center shadow-xs transition cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => scrollSlider('right')}
                aria-label="Weiter"
                className="w-10 h-10 rounded-full border border-stone-200 bg-white hover:border-[#F28611] hover:text-[#F28611] flex items-center justify-center shadow-xs transition cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          )}
        </div>

        {/* Brand Filter Pills */}
        <div className="flex items-center gap-2.5 overflow-x-auto pb-3 mb-6 scrollbar-hide">
          <button
            type="button"
            onClick={() => setActiveBrand('ALL')}
            className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeBrand === 'ALL'
                ? 'bg-[#F28611] text-white shadow-md shadow-[#F28611]/25'
                : 'bg-white border border-stone-200 text-stone-700 hover:border-[#F28611] hover:text-[#F28611]'
            }`}
          >
            🛴 Alle Elektroscooter ({products.length})
          </button>

          {configuredBrands.map((brand) => {
            const count = products.filter((p) => productMatchesBrand(p, brand)).length;
            const isActive = activeBrand === brand;
            return (
              <button
                key={brand}
                type="button"
                onClick={() => setActiveBrand(brand)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-[#0F1B2A] text-[#F59E0B] border border-[#0F1B2A] shadow-md'
                    : 'bg-white border border-stone-200 text-stone-700 hover:border-[#F28611] hover:text-[#F28611]'
                }`}
              >
                <span>{brand}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
                    isActive
                      ? 'bg-white/15 text-white'
                      : 'bg-stone-100 text-stone-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Product Grid or Slider */}
        {displayedProducts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center">
            <span className="text-4xl block mb-2">🛴</span>
            <p className="text-sm font-bold text-stone-800">
              Aktuell keine {activeBrand} Elektroscooter verfügbar.
            </p>
            <p className="text-xs text-stone-500 mt-1">
              Entdecken Sie in der Zwischenzeit unsere anderen Top-Marken.
            </p>
            <button
              type="button"
              onClick={() => setActiveBrand('ALL')}
              className="mt-4 px-5 py-2 rounded-full bg-[#F28611] hover:bg-[#D97706] text-white text-xs font-bold transition cursor-pointer"
            >
              Alle Elektroscooter anzeigen
            </button>
          </div>
        ) : useSlider ? (
          <div
            ref={sliderRef}
            className="flex gap-5 overflow-x-auto snap-x snap-mandatory pb-4 scrollbar-hide"
          >
            {displayedProducts.map(renderCard)}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {displayedProducts.map(renderCard)}
          </div>
        )}

        {/* Bottom View All CTA */}
        <div className="mt-8 flex justify-center">
          <Link
            href={
              activeBrand === 'ALL'
                ? '/elektroscooter'
                : `/shop?category=elektroscooter&brand=${encodeURIComponent(activeBrand)}`
            }
            className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#0F1B2A] hover:bg-[#F28611] text-white text-xs sm:text-sm font-extrabold tracking-wide shadow-md transition-all duration-300 hover:scale-105"
          >
            <span>
              {activeBrand === 'ALL'
                ? 'Alle Elektroscooter ansehen'
                : `Alle ${activeBrand} Elektroscooter ansehen`}
            </span>
            <span>&rarr;</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
