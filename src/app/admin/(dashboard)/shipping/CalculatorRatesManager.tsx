'use client';

import { useState } from 'react';
import {
  CountryShippingConfig,
  DEFAULT_SHIPPING_MATRIX,
  ParcelCategory,
} from '@/lib/shippingCalculator';
import { saveShippingCalculatorMatrix } from '@/actions/shipping';

export default function CalculatorRatesManager({
  initialMatrix,
}: {
  initialMatrix: CountryShippingConfig[];
}) {
  const [matrix, setMatrix] = useState<CountryShippingConfig[]>(initialMatrix);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [search, setSearch] = useState('');

  const updateRate = (
    code: string,
    cat: ParcelCategory,
    field: 'standard' | 'express' | 'freeAbove',
    rawValue: string
  ) => {
    setMatrix((prev) =>
      prev.map((c) => {
        if (c.code !== code) return c;
        const parsed =
          field === 'freeAbove'
            ? rawValue.trim() === ''
              ? null
              : Math.max(0, parseFloat(rawValue) || 0)
            : Math.max(0, parseFloat(rawValue) || 0);
        return {
          ...c,
          rates: {
            ...c.rates,
            [cat]: {
              ...c.rates[cat],
              [field]: parsed,
            },
          },
        };
      })
    );
  };

  const toggleActive = (code: string) => {
    setMatrix((prev) =>
      prev.map((c) => (c.code === code ? { ...c, isActive: !c.isActive } : c))
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setStatus(null);
    const res = await saveShippingCalculatorMatrix(matrix);
    if (res.success) {
      setStatus({
        type: 'success',
        text: 'Tarife gespeichert! Änderungen sind sofort im Versandkosten-Rechner & Checkout aktiv.',
      });
    } else {
      setStatus({
        type: 'error',
        text: res.error || 'Fehler beim Speichern der Tarife.',
      });
    }
    setSaving(false);
  };

  const handleResetDefaults = () => {
    if (!confirm('Alle Tarife auf die empfohlenen Standardwerte zurücksetzen?')) return;
    setMatrix(DEFAULT_SHIPPING_MATRIX);
    setStatus(null);
  };

  const filtered = matrix.filter(
    (c) =>
      !search.trim() ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-gray-200">
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <span>🚚</span>
            <span>Versandkosten-Rechner (Tarife nach Pakettyp &amp; Land)</span>
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Änderungen werden sofort im schwebenden Versandkosten-Rechner auf der Website sowie in den Versandzonen übernommen.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Land suchen..."
            className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 w-44"
          />
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-3.5 py-2 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition cursor-pointer"
          >
            Standardwerte
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 text-sm font-bold text-white bg-[#F28611] hover:bg-[#D97706] disabled:opacity-50 rounded-lg shadow-sm transition cursor-pointer"
          >
            {saving ? 'Speichert...' : 'Tarife speichern'}
          </button>
        </div>
      </div>

      {status && (
        <div
          className={`mt-4 px-4 py-3 rounded-lg text-sm font-medium border ${
            status.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-red-50 text-red-800 border-red-200'
          }`}
        >
          {status.text}
        </div>
      )}

      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-gray-50 border-y border-gray-200 text-gray-600 uppercase tracking-wider text-[11px]">
              <th className="py-3 px-3 font-bold">Land</th>
              <th className="py-3 px-2 font-bold text-center">Aktiv</th>
              <th className="py-3 px-2 font-bold bg-blue-50/50 text-blue-900">📦 Zubehör (Std / Exp €)</th>
              <th className="py-3 px-2 font-bold bg-amber-50/60 text-amber-900">🛴 Elektroscooter (Std / Exp / Frei ab €)</th>
              <th className="py-3 px-2 font-bold bg-orange-50/70 text-orange-900">🚲 Fahrräder (Std / Exp / Frei ab €)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((country) => (
              <tr
                key={country.code}
                className={`hover:bg-gray-50/80 transition ${!country.isActive ? 'opacity-50' : ''}`}
              >
                <td className="py-2.5 px-3 font-semibold text-gray-900 whitespace-nowrap">
                  <span className="mr-1.5 text-base">{country.flag}</span>
                  <span>{country.name}</span>
                  <span className="ml-1.5 text-[10px] text-gray-400 font-mono">{country.code}</span>
                </td>

                <td className="py-2.5 px-2 text-center">
                  <input
                    type="checkbox"
                    checked={country.isActive}
                    onChange={() => toggleActive(country.code)}
                    className="w-4 h-4 accent-[#F28611] cursor-pointer"
                  />
                </td>

                {/* Zubehör */}
                <td className="py-2.5 px-2 bg-blue-50/20">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={country.rates.zubehoer.standard}
                      onChange={(e) => updateRate(country.code, 'zubehoer', 'standard', e.target.value)}
                      title="Zubehör Standard (€)"
                      className="w-16 px-2 py-1 border border-gray-300 rounded text-right font-mono"
                    />
                    <span className="text-gray-400">/</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={country.rates.zubehoer.express}
                      onChange={(e) => updateRate(country.code, 'zubehoer', 'express', e.target.value)}
                      title="Zubehör Express (€)"
                      className="w-16 px-2 py-1 border border-gray-300 rounded text-right font-mono"
                    />
                  </div>
                </td>

                {/* Elektroscooter */}
                <td className="py-2.5 px-2 bg-amber-50/25">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={country.rates.elektroscooter.standard}
                      onChange={(e) => updateRate(country.code, 'elektroscooter', 'standard', e.target.value)}
                      title="Elektroscooter Standard (€)"
                      className="w-16 px-2 py-1 border border-gray-300 rounded text-right font-mono"
                    />
                    <span className="text-gray-400">/</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={country.rates.elektroscooter.express}
                      onChange={(e) => updateRate(country.code, 'elektroscooter', 'express', e.target.value)}
                      title="Elektroscooter Express (€)"
                      className="w-16 px-2 py-1 border border-gray-300 rounded text-right font-mono"
                    />
                    <span className="text-gray-400">/</span>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      placeholder="—"
                      value={country.rates.elektroscooter.freeAbove ?? ''}
                      onChange={(e) => updateRate(country.code, 'elektroscooter', 'freeAbove', e.target.value)}
                      title="Kostenloser Standardversand ab (€) – leer lassen wenn nie kostenlos"
                      className="w-16 px-2 py-1 border border-gray-300 rounded text-right font-mono placeholder:text-gray-300"
                    />
                  </div>
                </td>

                {/* Fahrräder */}
                <td className="py-2.5 px-2 bg-orange-50/30">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={country.rates.fahrrad.standard}
                      onChange={(e) => updateRate(country.code, 'fahrrad', 'standard', e.target.value)}
                      title="Fahrräder Standard (€)"
                      className="w-16 px-2 py-1 border border-gray-300 rounded text-right font-mono"
                    />
                    <span className="text-gray-400">/</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={country.rates.fahrrad.express}
                      onChange={(e) => updateRate(country.code, 'fahrrad', 'express', e.target.value)}
                      title="Fahrräder Express (€)"
                      className="w-16 px-2 py-1 border border-gray-300 rounded text-right font-mono"
                    />
                    <span className="text-gray-400">/</span>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      placeholder="—"
                      value={country.rates.fahrrad.freeAbove ?? ''}
                      onChange={(e) => updateRate(country.code, 'fahrrad', 'freeAbove', e.target.value)}
                      title="Kostenloser Standardversand ab (€) – leer lassen wenn nie kostenlos"
                      className="w-16 px-2 py-1 border border-gray-300 rounded text-right font-mono placeholder:text-gray-300"
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
