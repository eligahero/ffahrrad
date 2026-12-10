import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  DEFAULT_SHIPPING_MATRIX,
  SHIPPING_CALCULATOR_SETTING_KEY,
  parseShippingMatrix,
} from '@/lib/shippingCalculator';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [matrixSetting, zones, rawProducts] = await Promise.all([
      prisma.setting.findUnique({ where: { key: SHIPPING_CALCULATOR_SETTING_KEY } }),
      prisma.shippingZone.findMany({
        where: { isActive: true },
        include: { methods: { where: { isActive: true } } },
      }),
      prisma.product.findMany({
        where: { isDeleted: false },
        select: {
          id: true,
          title: true,
          slug: true,
          price: true,
          images: true,
          brand: { select: { name: true } },
          categories: { select: { name: true, slug: true } },
        },
        orderBy: [{ isBestSeller: 'desc' }, { updatedAt: 'desc' }],
        take: 400,
      }),
    ]);

    // 1. Build live countries matrix:
    // If Admin saved SHIPPING_CALCULATOR_MATRIX, use it directly;
    // otherwise merge DEFAULT_SHIPPING_MATRIX with live ShippingZone Fahrrad rates.
    let countries = parseShippingMatrix(matrixSetting?.value);

    if (!matrixSetting?.value && zones.length > 0) {
      const normalize = (s: string) => s.trim().toLowerCase();
      countries = DEFAULT_SHIPPING_MATRIX.map((c) => {
        const z = zones.find((zone) => normalize(zone.name) === normalize(c.name));
        if (!z) return c;
        const std = z.methods.find((m) => /standard/i.test(m.type));
        const exp = z.methods.find((m) => /express/i.test(m.type));
        return {
          ...c,
          rates: {
            ...c.rates,
            fahrrad: {
              ...c.rates.fahrrad,
              ...(c.code !== 'DE' && std ? { standard: std.rate } : {}),
              ...(c.code !== 'DE' && exp ? { express: exp.rate } : {}),
            },
          },
        };
      });
    }

    const activeCountries = countries.filter((c) => c.isActive);

    // 2. Dynamically classify real DB products into the 3 parcel categories
    const products: {
      fahrrad: any[];
      elektroscooter: any[];
      zubehoer: any[];
    } = {
      fahrrad: [],
      elektroscooter: [],
      zubehoer: [],
    };

    const ZUBEHOER_SLUGS = new Set([
      'zubehoer',
      'fahrradzubehoer',
      'pedale',
      'schutzbleche',
      'akkus',
      'sportuhren',
      'navigation',
      'fahrradcomputer',
      'gps-fahrradcomputer',
      'transport',
      'fahrradtraeger',
      'hecktraeger',
      'dachtraeger',
      'kupplungstraeger',
      'fahrradanhaenger',
      'kinderanhaenger',
      'hundeanhaenger',
      'transportanhaenger',
    ]);

    for (const p of rawProducts) {
      const catSlugs = (p.categories || []).map((c) => (c.slug || '').toLowerCase());
      const item = {
        id: p.id,
        title: p.title,
        slug: p.slug,
        price: p.price,
        image: p.images?.[0] || '',
        brand: p.brand?.name || undefined,
        categoryName: p.categories?.[0]?.name || '',
      };

      if (catSlugs.some((s) => s.includes('scooter') || s.includes('roller'))) {
        products.elektroscooter.push(item);
      } else if (catSlugs.some((s) => ZUBEHOER_SLUGS.has(s) || s.includes('zubehoer'))) {
        if (products.zubehoer.length < 80) products.zubehoer.push(item);
      } else {
        if (products.fahrrad.length < 120) products.fahrrad.push(item);
      }
    }

    return NextResponse.json(
      { countries: activeCountries, products },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error) {
    console.error('Error in GET /api/shipping-calculator:', error);
    return NextResponse.json(
      { countries: DEFAULT_SHIPPING_MATRIX.filter((c) => c.isActive), products: { fahrrad: [], elektroscooter: [], zubehoer: [] } },
      { status: 200 }
    );
  }
}
