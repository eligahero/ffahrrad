import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { getCachedHeatingGuideBlogs } from '@/lib/cache';

export default async function HeatingGuideBlogs() {
  let articles: any[] = [];
  try {
    articles = await getCachedHeatingGuideBlogs(3);
  } catch (e) {
    console.error('Error fetching articles for HeatingGuideBlogs', e);
  }

  const fallbackArticles = [
    {
      id: 'a1',
      title: 'Wie wählt man das perfekte E-Bike? Ein umfassender Leitfaden',
      slug: 'wie-waehlt-man-das-perfekte-e-bike-ein-umfassender-leitfaden-fuer-anfaenger',
      category: 'Kaufberatung',
      excerpt: 'Erfahren Sie, welcher Motor, welche Akkukapazität und welcher Rahmentyp optimal zu Ihrem Fahrstil passen.',
      image: null,
      icon: '⚡'
    },
    {
      id: 'a2',
      title: 'Gravel oder Mountainbike: Welches Fahrrad passt zu Ihnen?',
      slug: 'gravel-oder-mountainbike-welches-fahrrad-passt-zu-ihnen',
      category: 'Vergleich',
      excerpt: 'Die wichtigsten Unterschiede bei Geometrie, Bereifung und Einsatzbereich für Straße, Schotter und Trails.',
      image: null,
      icon: '🚵'
    },
    {
      id: 'a3',
      title: 'Fahrradwartung & Pflege: So verlängern Sie die Lebensdauer',
      slug: 'fahrradwartung-reparaturen-so-verlaengern-sie-die-lebensdauer-ihres-fahrrads',
      category: 'Wartung & Tipps',
      excerpt: 'Praktische Tipps zur Kettenpflege, Bremsenkontrolle und Akku-Lagerung für jahrelange Fahrfreude.',
      image: null,
      icon: '🔧'
    }
  ];

  const items = articles.length > 0 ? articles : fallbackArticles;

  const getArticleIcon = (slug?: string, title?: string, fallbackIcon?: string) => {
    if (fallbackIcon) return fallbackIcon;
    const s = ((slug || '') + ' ' + (title || '')).toLowerCase();
    if (s.includes('e-bike') || s.includes('akku')) return '⚡';
    if (s.includes('mtb') || s.includes('mountain') || s.includes('gravel')) return '🚵';
    if (s.includes('wartung') || s.includes('pflege')) return '🔧';
    return '🚲';
  };

  return (
    <section id="fahrrad-ratgeber" className="py-14 bg-white border-t border-stone-200">
      <div className="max-w-7xl mx-auto px-4">

        {/* Header Section */}
        <div className="flex items-end justify-between gap-3 mb-6 sm:mb-8">
          <div className="min-w-0">
            <span className="text-[#F28611] font-bold text-[11px] sm:text-xs uppercase tracking-wider block">
              Tipps &amp; Ratgeber
            </span>
            <h2 className="text-[17px] sm:text-2xl lg:text-3xl font-extrabold text-stone-900 tracking-tight leading-tight whitespace-nowrap sm:whitespace-normal">
              Fahrrad- &amp; E-Bike-Ratgeber
            </h2>
          </div>
          <Link
            href="/blog"
            className="text-xs sm:text-sm font-bold text-[#F28611] hover:text-[#D97706] flex items-center gap-1 shrink-0 transition-colors group pb-0.5"
          >
            <span>Alle Artikel</span>
            <span className="group-hover:translate-x-0.5 transition-transform">&rarr;</span>
          </Link>
        </div>

        {/* 3 Articles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {items.map((art: any) => (
            <article
              key={art.id}
              className="bg-stone-50 rounded-2xl border border-stone-200 overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all group flex flex-col justify-between"
            >
              <div>
                <div className="h-44 bg-gradient-to-br from-stone-100 to-stone-200 flex items-center justify-center text-5xl overflow-hidden relative">
                  {art.image ? (
                    <Image
                      src={art.image}
                      alt={art.title}
                      width={600}
                      height={400}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <span className="select-none">{getArticleIcon(art.slug, art.title, art.icon)}</span>
                  )}
                </div>

                <div className="p-5">
                  <span className="text-[11px] font-bold text-[#F28611] uppercase tracking-wider block">
                    {art.category || 'Fahrrad-Ratgeber'}
                  </span>
                  <Link href={`/blog/${art.slug}`}>
                    <h3 className="font-bold text-stone-900 text-base mt-1 group-hover:text-[#F28611] transition-colors line-clamp-2">
                      {art.title}
                    </h3>
                  </Link>
                  <p className="text-xs text-stone-500 mt-2 line-clamp-3 leading-relaxed">
                    {art.excerpt}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-0">
                <Link
                  href={`/blog/${art.slug}`}
                  className="inline-flex items-center text-xs font-bold text-stone-900 hover:text-[#F28611] transition-colors gap-1"
                >
                  Artikel lesen &rarr;
                </Link>
              </div>
            </article>
          ))}
        </div>

      </div>
    </section>
  );
}
