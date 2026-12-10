import type { Metadata } from 'next';
import MergedHeroSlider from '@/components/home/MergedHeroSlider';
import Newsletter from '@/components/home/Newsletter';
import PromoBanners from '@/components/home/PromoBanners';
import FullWidthBanner from '@/components/home/FullWidthBanner';
import TrustBar from '@/components/home/TrustBar';
import CategoryExplorer from '@/components/home/CategoryExplorer';
import FeaturedProductTabs from '@/components/home/FeaturedProductTabs';
import ElektroscooterSection from '@/components/home/ElektroscooterSection';
import HeatingGuideBlogs from '@/components/home/HeatingGuideBlogs';
import { SectionConfig } from '@/app/admin/(dashboard)/landing/LandingForm';
import { getCachedSettings, getCachedHomepageData } from '@/lib/cache';

// Multi-Level Caching (Anti-Fluid CPU Rule #3): ISR 1-hour revalidation
export const revalidate = 3600;

export const metadata: Metadata = {
  alternates: {
    canonical: '/',
  },
};

export default async function Home() {
  const [settings, homepageData] = await Promise.all([
    getCachedSettings(),
    getCachedHomepageData(),
  ]);

  const { promoProducts, scooterProducts } = homepageData;

  let layout: SectionConfig[] = [];
  try {
    if (settings.HOMEPAGE_LAYOUT) {
      layout = JSON.parse(settings.HOMEPAGE_LAYOUT);
    } else {
      layout = [
        { id: 'sec_1', type: 'Hero', name: 'Hero', enabled: true, settings: {} },
        { id: 'sec_featured', type: 'FeaturedProductTabs', name: 'Ausgewählte Fahrräder', enabled: true, settings: {} },
        { id: 'sec_scooters', type: 'Elektroscooter', name: 'Elektroscooter nach Marken', enabled: true, settings: { eyebrow: 'E-MOBILITÄT & URBAN', title: 'Elektroscooter nach Marken', brands: ['SEGWAY', 'XIAOMI'] } },
        { id: 'sec_blogs', type: 'HeatingGuideBlogs', name: 'Fahrrad-Ratgeber', enabled: true, settings: {} },
        { id: 'sec_newsletter', type: 'Newsletter', name: 'Newsletter', enabled: true, settings: {} }
      ];
    }
  } catch (e) {
    console.error('Failed to parse HOMEPAGE_LAYOUT', e);
  }

  const renderSection = (section: SectionConfig) => {
    switch (section.type) {
      case 'Hero':
        return (
          <div key={section.id}>
            <MergedHeroSlider config={section.settings} />
            <TrustBar />
            <CategoryExplorer />
          </div>
        );
      case 'FeaturedProductTabs':
      case 'BestDeals':
      case 'ProductGrid':
        return <FeaturedProductTabs key={section.id} initialProducts={promoProducts} />;
      case 'Elektroscooter':
        return (
          <ElektroscooterSection
            key={section.id}
            products={scooterProducts || []}
            config={section.settings}
          />
        );
      case 'ShippingSimulator':
      case 'BestSeller':
        // Replaced by the global floating ShippingCalculatorModal button
        return null;
      case 'HeatingGuideBlogs':
      case 'LatestBlogs':
        return <HeatingGuideBlogs key={section.id} />;
      case 'Newsletter':
        return <Newsletter key={section.id} config={section.settings} />;
      case 'PromoBanners':
        return <PromoBanners key={section.id} config={section.settings} />;
      case 'FullWidthBanner':
        return <FullWidthBanner key={section.id} config={section.settings} />;
      default:
        return null;
    }
  };

  const hasExplicitScooterSection = layout.some((s) => s.type === 'Elektroscooter');
  const activeSections = layout.filter((s) => s.enabled);

  return (
    <main className="min-h-screen bg-stone-50 text-stone-900 selection:bg-orange-500 selection:text-white">
      {activeSections.map((section) => {
        const rendered = renderSection(section);
        // If HOMEPAGE_LAYOUT in DB predates the Elektroscooter section, auto-render it right after FeaturedProductTabs
        if (!hasExplicitScooterSection && section.type === 'FeaturedProductTabs') {
          return (
            <div key={`${section.id}_with_scooters`}>
              {rendered}
              <ElektroscooterSection
                products={scooterProducts || []}
                config={{ eyebrow: 'E-MOBILITÄT & URBAN', title: 'Elektroscooter nach Marken', brands: ['SEGWAY', 'XIAOMI'] }}
              />
            </div>
          );
        }
        return rendered;
      })}
    </main>
  );
}
