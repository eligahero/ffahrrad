'use client';

import { useState } from 'react';
import { SectionConfig } from '@/app/admin/(dashboard)/landing/LandingForm';

const SUGGESTED_BRANDS = ['SEGWAY', 'XIAOMI', 'NIU', 'EGRET', 'SOFLOW', 'NAVEE', 'ACER'];

interface ElektroscooterEditorProps {
  section: SectionConfig;
  updateSectionSettings: (id: string, keyOrUpdates: string | Record<string, any>, value?: any) => void;
}

export default function ElektroscooterEditor({
  section,
  updateSectionSettings,
}: ElektroscooterEditorProps) {
  const [newBrand, setNewBrand] = useState('');

  const brands: string[] = Array.isArray(section.settings?.brands)
    ? section.settings.brands
    : typeof section.settings?.brands === 'string'
    ? section.settings.brands.split(/[,;\n]+/).map((b: string) => b.trim()).filter(Boolean)
    : ['SEGWAY', 'XIAOMI'];

  const setBrands = (next: string[]) => {
    updateSectionSettings(section.id, 'brands', next);
  };

  const addBrand = (name: string) => {
    const cleaned = name.trim().toUpperCase();
    if (!cleaned) return;
    if (brands.some((b) => b.toUpperCase() === cleaned)) {
      setNewBrand('');
      return;
    }
    setBrands([...brands, cleaned]);
    setNewBrand('');
  };

  const removeBrand = (index: number) => {
    setBrands(brands.filter((_, i) => i !== index));
  };

  const moveBrand = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= brands.length) return;
    const copy = [...brands];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setBrands(copy);
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-gray-700 mb-1">
          Über-Titel (Eyebrow)
        </label>
        <input
          type="text"
          value={section.settings?.eyebrow ?? 'E-MOBILITÄT & URBAN'}
          onChange={(e) => updateSectionSettings(section.id, 'eyebrow', e.target.value)}
          className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-gray-700 mb-1">
          Sektionstitel
        </label>
        <input
          type="text"
          value={section.settings?.title ?? 'Elektroscooter nach Marken'}
          onChange={(e) => updateSectionSettings(section.id, 'title', e.target.value)}
          className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
        />
      </div>

      <div className="border-t pt-3">
        <label className="block text-xs font-bold text-gray-700 mb-1">
          Angezeigte Marken (manuell festlegen)
        </label>
        <p className="text-[11px] text-gray-500 mb-2">
          Fügen Sie die Marken hinzu, die als Filter-Tabs in der Elektroscooter-Sektion erscheinen sollen (z. B. SEGWAY, XIAOMI).
        </p>

        {/* Active Brand List */}
        <div className="space-y-1.5 mb-3">
          {brands.length === 0 ? (
            <p className="text-xs text-gray-400 italic">Keine Marke definiert.</p>
          ) : (
            brands.map((brand, idx) => (
              <div
                key={brand}
                className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-stone-100 border border-stone-200 text-xs font-bold text-stone-800"
              >
                <span>🛴 {brand}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveBrand(idx, -1)}
                    className="p-1 text-stone-500 hover:text-stone-900 disabled:opacity-30 cursor-pointer"
                    title="Nach oben"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={idx === brands.length - 1}
                    onClick={() => moveBrand(idx, 1)}
                    className="p-1 text-stone-500 hover:text-stone-900 disabled:opacity-30 cursor-pointer"
                    title="Nach unten"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBrand(idx)}
                    className="p-1 text-red-500 hover:text-red-700 cursor-pointer"
                    title="Entfernen"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Add Custom Brand Input */}
        <div className="flex gap-1.5 mb-3">
          <input
            type="text"
            value={newBrand}
            onChange={(e) => setNewBrand(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addBrand(newBrand);
              }
            }}
            placeholder="Neue Marke (z. B. XIAOMI)..."
            className="flex-1 px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
          <button
            type="button"
            onClick={() => addBrand(newBrand)}
            className="px-3 py-1.5 text-xs font-bold bg-[#F28611] hover:bg-[#D97706] text-white rounded-lg transition cursor-pointer shrink-0"
          >
            + Hinzufügen
          </button>
        </div>

        {/* Quick-Add Suggestions */}
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1.5">
            Schnellauswahl
          </span>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_BRANDS.filter(
              (s) => !brands.some((b) => b.toUpperCase() === s)
            ).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => addBrand(s)}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white border border-gray-300 hover:border-[#F28611] hover:text-[#F28611] text-gray-600 transition cursor-pointer"
              >
                + {s}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
