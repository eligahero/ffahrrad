'use client';

import React from 'react';

interface CountryFlagProps {
  code: string;
  className?: string;
}

/**
 * Crisp inline SVG country flags for all supported European shipping countries.
 * Avoids Windows Chrome/Edge fallback where Unicode flag emojis render as "DE", "FR", etc.
 */
export default function CountryFlag({ code, className = 'w-5 h-3.5 rounded-[2px] shrink-0 shadow-2xs ring-1 ring-black/10' }: CountryFlagProps) {
  const c = (code || '').toUpperCase();

  switch (c) {
    case 'DE':
      return (
        <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
          <rect width="3" height="2" fill="#FFCE00" />
          <rect width="3" height="1.333" fill="#DD0000" />
          <rect width="3" height="0.667" fill="#000000" />
        </svg>
      );
    case 'AT':
      return (
        <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
          <rect width="3" height="2" fill="#ED2939" />
          <rect y="0.667" width="3" height="0.667" fill="#FFFFFF" />
        </svg>
      );
    case 'CH':
      return (
        <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
          <rect width="3" height="2" fill="#DA291C" />
          <rect x="1.25" y="0.35" width="0.5" height="1.3" fill="#FFFFFF" />
          <rect x="0.85" y="0.75" width="1.3" height="0.5" fill="#FFFFFF" />
        </svg>
      );
    case 'BE':
      return (
        <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
          <rect width="1" height="2" fill="#000000" />
          <rect x="1" width="1" height="2" fill="#FDDA24" />
          <rect x="2" width="1" height="2" fill="#EF3340" />
        </svg>
      );
    case 'NL':
      return (
        <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
          <rect width="3" height="2" fill="#21468B" />
          <rect width="3" height="1.333" fill="#FFFFFF" />
          <rect width="3" height="0.667" fill="#AE1C28" />
        </svg>
      );
    case 'LU':
      return (
        <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
          <rect width="3" height="2" fill="#00A1DE" />
          <rect width="3" height="1.333" fill="#FFFFFF" />
          <rect width="3" height="0.667" fill="#ED2939" />
        </svg>
      );
    case 'FR':
      return (
        <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
          <rect width="1" height="2" fill="#002395" />
          <rect x="1" width="1" height="2" fill="#FFFFFF" />
          <rect x="2" width="1" height="2" fill="#ED2939" />
        </svg>
      );
    case 'IT':
      return (
        <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
          <rect width="1" height="2" fill="#009246" />
          <rect x="1" width="1" height="2" fill="#FFFFFF" />
          <rect x="2" width="1" height="2" fill="#CE2B37" />
        </svg>
      );
    case 'ES':
      return (
        <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
          <rect width="3" height="2" fill="#AA151B" />
          <rect y="0.5" width="3" height="1" fill="#F1BF00" />
          <rect x="0.65" y="0.72" width="0.32" height="0.52" rx="0.06" fill="#AA151B" />
        </svg>
      );
    case 'PT':
      return (
        <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
          <rect width="3" height="2" fill="#FF0000" />
          <rect width="1.2" height="2" fill="#006600" />
          <circle cx="1.2" cy="1" r="0.38" fill="#FFFF00" />
          <rect x="1.05" y="0.82" width="0.3" height="0.36" rx="0.05" fill="#FF0000" />
        </svg>
      );
    case 'CZ':
      return (
        <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
          <rect width="3" height="1" fill="#FFFFFF" />
          <rect y="1" width="3" height="1" fill="#D7141A" />
          <polygon points="0,0 1.4,1 0,2" fill="#11457E" />
        </svg>
      );
    case 'SK':
      return (
        <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
          <rect width="3" height="0.667" fill="#FFFFFF" />
          <rect y="0.667" width="3" height="0.667" fill="#0B4EA2" />
          <rect y="1.333" width="3" height="0.667" fill="#EE1C25" />
          <rect x="0.6" y="0.6" width="0.45" height="0.75" rx="0.1" fill="#EE1C25" stroke="#FFFFFF" strokeWidth="0.06" />
        </svg>
      );
    case 'SI':
      return (
        <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
          <rect width="3" height="0.667" fill="#FFFFFF" />
          <rect y="0.667" width="3" height="0.667" fill="#005DA4" />
          <rect y="1.333" width="3" height="0.667" fill="#ED1C24" />
          <rect x="0.55" y="0.45" width="0.4" height="0.52" rx="0.08" fill="#005DA4" stroke="#FFFFFF" strokeWidth="0.05" />
        </svg>
      );
    case 'HU':
      return (
        <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
          <rect width="3" height="0.667" fill="#CD2A3E" />
          <rect y="0.667" width="3" height="0.667" fill="#FFFFFF" />
          <rect y="1.333" width="3" height="0.667" fill="#436F4D" />
        </svg>
      );
    case 'FI':
      return (
        <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
          <rect width="3" height="2" fill="#FFFFFF" />
          <rect x="0.85" width="0.48" height="2" fill="#003580" />
          <rect y="0.76" width="3" height="0.48" fill="#003580" />
        </svg>
      );
    case 'DK':
      return (
        <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
          <rect width="3" height="2" fill="#C8102E" />
          <rect x="0.85" width="0.34" height="2" fill="#FFFFFF" />
          <rect y="0.83" width="3" height="0.34" fill="#FFFFFF" />
        </svg>
      );
    case 'PL':
      return (
        <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
          <rect width="3" height="1" fill="#FFFFFF" />
          <rect y="1" width="3" height="1" fill="#DC143C" />
        </svg>
      );
    case 'HR':
      return (
        <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
          <rect width="3" height="0.667" fill="#FF0000" />
          <rect y="0.667" width="3" height="0.667" fill="#FFFFFF" />
          <rect y="1.333" width="3" height="0.667" fill="#171796" />
          <rect x="1.25" y="0.62" width="0.5" height="0.65" rx="0.06" fill="#FF0000" stroke="#FFFFFF" strokeWidth="0.05" />
        </svg>
      );
    case 'GR':
      return (
        <svg viewBox="0 0 27 18" className={className} aria-hidden="true">
          <rect width="27" height="18" fill="#0D5EAF" />
          <rect y="2" width="27" height="2" fill="#FFFFFF" />
          <rect y="6" width="27" height="2" fill="#FFFFFF" />
          <rect y="10" width="27" height="2" fill="#FFFFFF" />
          <rect y="14" width="27" height="2" fill="#FFFFFF" />
          <rect width="10" height="10" fill="#0D5EAF" />
          <rect x="4" width="2" height="10" fill="#FFFFFF" />
          <rect y="4" width="10" height="2" fill="#FFFFFF" />
        </svg>
      );
    case 'RO':
      return (
        <svg viewBox="0 0 3 2" className={className} aria-hidden="true">
          <rect width="1" height="2" fill="#002B7F" />
          <rect x="1" width="1" height="2" fill="#FCD116" />
          <rect x="2" width="1" height="2" fill="#CE1126" />
        </svg>
      );
    default:
      return (
        <span className="inline-flex items-center justify-center w-5 h-3.5 rounded-[2px] bg-stone-200 text-[9px] font-bold text-stone-700 shrink-0">
          {c || 'EU'}
        </span>
      );
  }
}
