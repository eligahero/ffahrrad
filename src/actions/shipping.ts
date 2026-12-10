'use server';

import prisma from '@/lib/prisma';
import { revalidatePath, updateTag } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import {
  CountryShippingConfig,
  DEFAULT_SHIPPING_MATRIX,
  SHIPPING_CALCULATOR_SETTING_KEY,
  parseShippingMatrix,
} from '@/lib/shippingCalculator';

// --- ZONES ---

export async function getShippingZones() {
  await requireAdmin();
  try {
    const zones = await prisma.shippingZone.findMany({
      orderBy: { name: 'asc' },
      include: {
        methods: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });
    return zones;
  } catch (error) {
    console.error('Error fetching shipping zones:', error);
    return [];
  }
}

export async function createShippingZone(data: { name: string; isActive?: boolean }) {
  await requireAdmin();
  try {
    const zone = await prisma.shippingZone.create({
      data,
    });
    revalidatePath('/admin/shipping');
    updateTag('shipping');
    return { success: true, zone };
  } catch (error: any) {
    console.error('Error creating shipping zone:', error);
    return { success: false, error: error.message };
  }
}

export async function updateShippingZone(id: string, data: { name?: string; isActive?: boolean }) {
  await requireAdmin();
  try {
    const zone = await prisma.shippingZone.update({
      where: { id },
      data,
    });
    revalidatePath('/admin/shipping');
    updateTag('shipping');
    return { success: true, zone };
  } catch (error: any) {
    console.error('Error updating shipping zone:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteShippingZone(id: string) {
  await requireAdmin();
  try {
    await prisma.shippingZone.delete({
      where: { id },
    });
    revalidatePath('/admin/shipping');
    updateTag('shipping');
    return { success: true };
  } catch (error: any) {
    console.error('Error deleting shipping zone:', error);
    return { success: false, error: error.message };
  }
}

// --- METHODS ---

export async function addShippingMethod(zoneId: string, data: { type: string; rate: number; minOrderAmount?: number; isActive?: boolean }) {
  await requireAdmin();
  try {
    const method = await prisma.shippingMethod.create({
      data: {
        zoneId,
        type: data.type,
        rate: data.rate,
        minOrderAmount: data.minOrderAmount,
        isActive: data.isActive
      }
    });
    revalidatePath('/admin/shipping');
    updateTag('shipping');
    return { success: true, method };
  } catch (error: any) {
    console.error('Error adding shipping method:', error);
    return { success: false, error: error.message };
  }
}

export async function updateShippingMethod(id: string, data: { type?: string; rate?: number; minOrderAmount?: number | null; isActive?: boolean }) {
  await requireAdmin();
  try {
    const method = await prisma.shippingMethod.update({
      where: { id },
      data,
    });
    revalidatePath('/admin/shipping');
    updateTag('shipping');
    return { success: true, method };
  } catch (error: any) {
    console.error('Error updating shipping method:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteShippingMethod(id: string) {
  await requireAdmin();
  try {
    await prisma.shippingMethod.delete({
      where: { id },
    });
    revalidatePath('/admin/shipping');
    updateTag('shipping');
    return { success: true };
  } catch (error: any) {
    console.error('Error deleting shipping method:', error);
    return { success: false, error: error.message };
  }
}

// --- DYNAMIC SHIPPING CALCULATOR MATRIX (Admin Settings) ---

export async function getShippingCalculatorMatrix(): Promise<CountryShippingConfig[]> {
  await requireAdmin();
  try {
    const setting = await prisma.setting.findUnique({
      where: { key: SHIPPING_CALCULATOR_SETTING_KEY },
    });
    return parseShippingMatrix(setting?.value);
  } catch (error) {
    console.error('Error fetching shipping calculator matrix:', error);
    return DEFAULT_SHIPPING_MATRIX;
  }
}

export async function saveShippingCalculatorMatrix(matrix: CountryShippingConfig[]) {
  await requireAdmin();
  try {
    await prisma.setting.upsert({
      where: { key: SHIPPING_CALCULATOR_SETTING_KEY },
      update: { value: JSON.stringify(matrix) },
      create: { key: SHIPPING_CALCULATOR_SETTING_KEY, value: JSON.stringify(matrix) },
    });

    // Also sync Fahrrad base zones in ShippingZone table so Checkout stays aligned
    const existingZones = await prisma.shippingZone.findMany({ include: { methods: true } });
    const normalize = (s: string) => s.trim().toLowerCase();

    for (const country of matrix) {
      let zone = existingZones.find((z) => normalize(z.name) === normalize(country.name));
      if (!zone) {
        zone = await prisma.shippingZone.create({
          data: {
            name: country.name,
            isActive: country.isActive,
            methods: {
              create: [
                {
                  type: country.rates.fahrrad.freeAbove !== null ? 'Kostenloser Versand' : 'Standardversand',
                  rate: country.rates.fahrrad.freeAbove !== null ? 0 : country.rates.fahrrad.standard,
                  minOrderAmount: country.rates.fahrrad.freeAbove,
                  isActive: true,
                },
                {
                  type: 'Expressversand',
                  rate: country.rates.fahrrad.express,
                  minOrderAmount: null,
                  isActive: true,
                },
              ],
            },
          },
          include: { methods: true },
        });
      } else {
        if (zone.isActive !== country.isActive) {
          await prisma.shippingZone.update({
            where: { id: zone.id },
            data: { isActive: country.isActive },
          });
        }
        const stdMethod = zone.methods.find((m) => /standard|kostenlos|gratuit/i.test(m.type));
        const expMethod = zone.methods.find((m) => /express/i.test(m.type));
        if (stdMethod) {
          const isFreeRule = country.rates.fahrrad.freeAbove !== null;
          await prisma.shippingMethod.update({
            where: { id: stdMethod.id },
            data: {
              rate: isFreeRule ? 0 : country.rates.fahrrad.standard,
              minOrderAmount: country.rates.fahrrad.freeAbove,
            },
          });
        }
        if (expMethod) {
          await prisma.shippingMethod.update({
            where: { id: expMethod.id },
            data: { rate: country.rates.fahrrad.express },
          });
        }
      }
    }

    revalidatePath('/admin/shipping');
    revalidatePath('/');
    revalidatePath('/checkout');
    updateTag('shipping');
    updateTag('settings');
    return { success: true };
  } catch (error: any) {
    console.error('Error saving shipping calculator matrix:', error);
    return { success: false, error: error.message };
  }
}
