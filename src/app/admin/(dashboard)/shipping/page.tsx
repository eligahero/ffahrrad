import { getShippingZones, getShippingCalculatorMatrix } from '@/actions/shipping';
import ShippingManager from './ShippingManager';
import CalculatorRatesManager from './CalculatorRatesManager';
import { getTranslations } from 'next-intl/server';

export const metadata = {
  title: 'Versand & Tarife | Fahrrad Franke Admin',
};

export default async function ShippingPage() {
  const t = await getTranslations('AdminShipping');
  const [initialZones, initialMatrix] = await Promise.all([
    getShippingZones(),
    getShippingCalculatorMatrix(),
  ]);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">{t('title')}</h1>
        <p className="text-gray-500 mt-2">{t('subtitle')}</p>
      </div>

      {/* Dynamic Parcel-Type & Country Shipping Calculator Rates */}
      <CalculatorRatesManager initialMatrix={initialMatrix} />

      {/* Existing Checkout Shipping Zones */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <ShippingManager initialZones={initialZones} />
      </div>
    </div>
  );
}
