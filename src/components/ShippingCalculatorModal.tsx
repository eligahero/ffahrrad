'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import Price from '@/components/Price';
import CountryFlag from '@/components/CountryFlag';
import {
  CountryShippingConfig,
  DEFAULT_SHIPPING_MATRIX,
  PARCEL_CATEGORY_META,
  ParcelCategory,
  calculateShippingCost,
} from '@/lib/shippingCalculator';

interface CalcProduct {
  id: string;
  title: string;
  slug: string;
  price: number;
  image: string;
  brand?: string;
  categoryName?: string;
}

interface CalcApiResponse {
  countries: CountryShippingConfig[];
  products: Record<ParcelCategory, CalcProduct[]>;
}

const CATEGORIES: ParcelCategory[] = ['fahrrad', 'elektroscooter', 'zubehoer'];

export default function ShippingCalculatorModal() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [countries, setCountries] = useState<CountryShippingConfig[]>(DEFAULT_SHIPPING_MATRIX);
  const [products, setProducts] = useState<Record<ParcelCategory, CalcProduct[]>>({
    fahrrad: [],
    elektroscooter: [],
    zubehoer: [],
  });

  const [category, setCategory] = useState<ParcelCategory>('fahrrad');
  const [countryCode, setCountryCode] = useState<string>('DE');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [customValue, setCustomValue] = useState<string>('250');
  const [quantity, setQuantity] = useState<number>(1);
  const [productSearch, setProductSearch] = useState<string>('');
  const [isProductListOpen, setIsProductListOpen] = useState<boolean>(false);
  const [isCountryOpen, setIsCountryOpen] = useState<boolean>(false);

  // Fetch live rates & products every time the modal opens so Admin edits apply immediately
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoading(true);
    fetch('/api/shipping-calculator', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data: CalcApiResponse) => {
        if (cancelled) return;
        if (Array.isArray(data.countries) && data.countries.length > 0) {
          setCountries(data.countries);
          if (!data.countries.some((c) => c.code === countryCode)) {
            setCountryCode(data.countries[0].code);
          }
        }
        if (data.products) {
          setProducts(data.products);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const categoryProducts = products[category] || [];
  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return categoryProducts.slice(0, 30);
    return categoryProducts
      .filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          (p.brand && p.brand.toLowerCase().includes(q))
      )
      .slice(0, 30);
  }, [categoryProducts, productSearch]);

  const selectedProduct = useMemo(
    () => categoryProducts.find((p) => p.id === selectedProductId) || null,
    [categoryProducts, selectedProductId]
  );

  const activeCountry = useMemo(
    () => countries.find((c) => c.code === countryCode) || countries[0] || DEFAULT_SHIPPING_MATRIX[0],
    [countries, countryCode]
  );

  const effectiveSubtotal = selectedProduct
    ? selectedProduct.price * quantity
    : Math.max(0, parseFloat(customValue) || 0) * quantity;

  const result = useMemo(
    () => calculateShippingCost(activeCountry, category, effectiveSubtotal),
    [activeCountry, category, effectiveSubtotal]
  );

  // Hide on admin, cart, checkout pages
  if (
    pathname?.startsWith('/admin') ||
    pathname?.startsWith('/checkout') ||
    pathname?.startsWith('/cart')
  ) {
    return null;
  }

  const handleCategoryChange = (next: ParcelCategory) => {
    setCategory(next);
    setSelectedProductId('');
    setProductSearch('');
    setIsProductListOpen(false);
    if (next === 'zubehoer') setCustomValue('45');
    else if (next === 'elektroscooter') setCustomValue('399');
    else setCustomValue('899');
  };

  return (
    <>
      {/* Floating Trigger Button (Bottom-Right, right above ChatWidget, leaving bottom-left free for Cookie Banner) */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Versandkosten berechnen"
        title="Versandkosten berechnen"
        className="fixed bottom-[164px] lg:bottom-[92px] right-6 z-40 group flex items-center gap-2 pl-2.5 pr-3.5 h-12 rounded-full bg-[#0F1B2A]/95 hover:bg-[#182535] text-white border border-white/15 backdrop-blur-md shadow-xl shadow-black/25 transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
      >
        <span className="w-7 h-7 rounded-full bg-[#F28611]/20 text-[#F59E0B] group-hover:bg-[#F28611] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
          <svg
            className="w-4 h-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
            <path d="M15 18H9" />
            <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
            <circle cx="17" cy="18" r="2" />
            <circle cx="7" cy="18" r="2" />
          </svg>
        </span>
        <span className="text-xs font-bold tracking-wide whitespace-nowrap">
          Versand
        </span>
      </button>

      {/* Modal Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 animate-in fade-in duration-150"
          onClick={() => setIsOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="shipping-calc-title"
        >
          <div
            className="w-full max-w-[680px] bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-stone-200 overflow-hidden max-h-[96vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Compact Modal Header */}
            <div className="bg-gradient-to-r from-[#0B131E] via-[#0F1B2A] to-[#182535] px-4 sm:px-6 py-3 sm:py-3.5 text-white flex items-center justify-between border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-full bg-[#F28611]/20 text-[#F59E0B] flex items-center justify-center text-base shrink-0">
                  🚚
                </span>
                <div className="min-w-0">
                  <span className="block text-[10px] font-bold uppercase tracking-widest text-[#F59E0B] leading-none">
                    Fahrrad Franke Logistik
                  </span>
                  <h2 id="shipping-calc-title" className="text-base sm:text-lg font-black tracking-tight leading-tight mt-0.5 truncate">
                    Versandkosten-Rechner
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Schließen"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-stone-200 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Compact Modal Body (Fits on screen without scrolling on desktop/laptop) */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-3">
              {/* 1. Parcel Category Selector (Inline compact pills) */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1.5">
                  1. Kategorie / Pakettyp wählen
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {CATEGORIES.map((cat) => {
                    const meta = PARCEL_CATEGORY_META[cat];
                    const active = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => handleCategoryChange(cat)}
                        className={`px-2.5 py-2 rounded-xl border-2 text-left transition-all cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 ${
                          active
                            ? 'border-[#F28611] bg-orange-50/70 text-[#0B131E] shadow-xs'
                            : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:bg-stone-50'
                        }`}
                      >
                        <span className="text-base sm:text-lg leading-none shrink-0">{meta.icon}</span>
                        <span className="text-[11px] sm:text-xs font-extrabold leading-tight truncate">
                          {meta.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Destination Country + Order Value & Quantity */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Destination Country (Custom Dropdown with Crisp SVG Flags) */}
                <div className="relative">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                    2. Zielland
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCountryOpen((o) => !o);
                      setIsProductListOpen(false);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs sm:text-sm font-semibold text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#F28611] focus:border-[#F28611] cursor-pointer flex items-center justify-between gap-2"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <CountryFlag code={activeCountry.code} />
                      <span className="truncate">{activeCountry.name}</span>
                    </span>
                    <svg
                      className={`w-4 h-4 text-stone-500 shrink-0 transition-transform ${isCountryOpen ? 'rotate-180' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {isCountryOpen && (
                    <div className="absolute left-0 right-0 mt-1 bg-white border border-stone-200 rounded-xl shadow-xl max-h-56 overflow-y-auto z-40 py-1">
                      {countries.map((c) => {
                        const selected = c.code === countryCode;
                        return (
                          <button
                            key={c.code}
                            type="button"
                            onClick={() => {
                              setCountryCode(c.code);
                              setIsCountryOpen(false);
                            }}
                            className={`w-full text-left px-3 py-2 text-xs sm:text-sm flex items-center justify-between gap-2 transition cursor-pointer ${
                              selected
                                ? 'bg-orange-50 text-[#0B131E] font-bold'
                                : 'text-stone-700 hover:bg-stone-50 font-medium'
                            }`}
                          >
                            <span className="flex items-center gap-2.5 truncate">
                              <CountryFlag code={c.code} />
                              <span className="truncate">{c.name}</span>
                            </span>
                            {selected && <span className="text-[#F28611] text-xs font-black">✓</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Order Value / Quantity */}
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                    3. Warenwert (€) &amp; Menge
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={selectedProduct ? selectedProduct.price.toFixed(2) : customValue}
                      onChange={(e) => {
                        setSelectedProductId('');
                        setCustomValue(e.target.value);
                      }}
                      className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-xs sm:text-sm font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#F28611]"
                    />
                    <select
                      aria-label="Menge"
                      value={quantity}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                      className="w-16 px-2 py-2 rounded-xl border border-stone-300 bg-white text-xs sm:text-sm font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#F28611] cursor-pointer"
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n}×
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Optional Product Selector */}
              <div className="relative">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Optional: Direkt ein Produkt aus „{PARCEL_CATEGORY_META[category].label}“ auswählen
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={selectedProduct ? selectedProduct.title : productSearch}
                    onFocus={() => setIsProductListOpen(true)}
                    onChange={(e) => {
                      setSelectedProductId('');
                      setProductSearch(e.target.value);
                      setIsProductListOpen(true);
                    }}
                    placeholder={
                      loading
                        ? 'Produkte werden geladen...'
                        : `Produkt suchen (${categoryProducts.length} verfügbar)...`
                    }
                    className="w-full px-3 py-2 pr-8 rounded-xl border border-stone-300 text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#F28611]"
                  />
                  {(selectedProduct || productSearch) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProductId('');
                        setProductSearch('');
                        setIsProductListOpen(false);
                      }}
                      aria-label="Auswahl zurücksetzen"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1 cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {isProductListOpen && filteredProducts.length > 0 && (
                  <div className="absolute left-0 right-0 mt-1 bg-white border border-stone-200 rounded-xl shadow-xl max-h-44 overflow-y-auto z-30 divide-y divide-stone-100">
                    {filteredProducts.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSelectedProductId(p.id);
                          setProductSearch('');
                          setIsProductListOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-orange-50/70 flex items-center justify-between gap-3 transition cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-stone-100 shrink-0 relative overflow-hidden flex items-center justify-center">
                            {p.image ? (
                              <Image
                                src={p.image}
                                alt={p.title}
                                width={32}
                                height={32}
                                className="w-full h-full object-contain p-0.5"
                              />
                            ) : (
                              <span className="text-xs">{PARCEL_CATEGORY_META[category].icon}</span>
                            )}
                          </div>
                          <span className="text-xs font-semibold text-stone-800 truncate">
                            {p.title}
                          </span>
                        </div>
                        <Price amount={p.price} className="text-xs font-extrabold text-[#0B131E] shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Compact Live Calculation Result */}
              <div className="rounded-2xl bg-[#0F1B2A] text-white p-3.5 sm:p-4 space-y-2.5 border border-white/10">
                <div className="flex items-center justify-between gap-2 text-[11px] text-stone-300 border-b border-white/10 pb-2">
                  <span className="inline-flex items-center gap-2 truncate">
                    <CountryFlag code={activeCountry.code} className="w-4 h-3 rounded-[2px] shrink-0 ring-1 ring-white/20" />
                    <span className="truncate">
                      <strong className="text-white">{activeCountry.name}</strong> ·{' '}
                      {PARCEL_CATEGORY_META[category].label}
                    </span>
                  </span>
                  <span className="text-[#F59E0B] font-semibold shrink-0">{result.carrier}</span>
                </div>

                {/* Standard vs Express Cards */}
                <div className="grid grid-cols-2 gap-2.5">
                  {/* Standard */}
                  <div className="rounded-xl bg-white/5 border border-white/10 p-3 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-stone-300">
                        Standardversand
                      </span>
                      {result.isFreeStandard && (
                        <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                          Kostenlos
                        </span>
                      )}
                    </div>
                    <div className="text-xl sm:text-2xl font-black text-white my-0.5 leading-tight">
                      {result.isFreeStandard ? (
                        <span className="text-emerald-400">0,00 €</span>
                      ) : (
                        <Price amount={result.standardCost} />
                      )}
                    </div>
                    <p className="text-[11px] text-stone-400">
                      Lieferzeit: <strong className="text-stone-200">{result.deliveryDaysStd}</strong>
                    </p>
                  </div>

                  {/* Express */}
                  <div className="rounded-xl bg-[#F28611]/10 border border-[#F28611]/35 p-3 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#F59E0B]">
                        Expressversand
                      </span>
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full bg-[#F28611]/25 text-[#F59E0B]">
                        Priorität
                      </span>
                    </div>
                    <div className="text-xl sm:text-2xl font-black text-white my-0.5 leading-tight">
                      <Price amount={result.expressCost} />
                    </div>
                    <p className="text-[11px] text-stone-300">
                      Lieferzeit: <strong className="text-white">{result.deliveryDaysExp}</strong>
                    </p>
                  </div>
                </div>

                {/* Free shipping threshold hint */}
                {result.amountToFree > 0 && result.freeAbove !== null && (
                  <div className="rounded-xl bg-amber-500/15 border border-amber-400/30 px-3 py-2 text-[11px] text-amber-200">
                    💡 Noch <strong className="text-white"><Price amount={result.amountToFree} /></strong> bis zum kostenlosen Standardversand (ab <Price amount={result.freeAbove} />)!
                  </div>
                )}

                {/* Selected Product Footer Link */}
                {selectedProduct && (
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-3 text-xs">
                    <span className="text-stone-300 truncate">
                      Gesamt (Standard):{' '}
                      <strong className="text-white text-sm">
                        <Price amount={effectiveSubtotal + result.standardCost} />
                      </strong>
                    </span>
                    <Link
                      href={`/produto/${selectedProduct.slug}`}
                      onClick={() => setIsOpen(false)}
                      className="px-3.5 py-1.5 rounded-xl bg-[#F28611] hover:bg-[#D97706] text-white font-bold transition shrink-0"
                    >
                      Zum Produkt &rarr;
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
