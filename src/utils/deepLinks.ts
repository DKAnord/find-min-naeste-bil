import type { CarTrim, FuelType } from '../types/car';
import type { MarketMode } from '../types/criteria';

const dkkFormatter = new Intl.NumberFormat('da-DK', {
  maximumFractionDigits: 0,
});

/**
 * Formats a DKK amount in standard Danish style: "349.900 kr."
 */
export function formatDkk(amount: number): string {
  const rounded = Math.round(amount);
  return `${dkkFormatter.format(rounded)} kr.`;
}

/**
 * Formats a compact DKK amount for dense chart axes & badges: "350 t.kr."
 */
export function formatDkkCompact(amount: number): string {
  if (Math.abs(amount) >= 1000) {
    return `${Math.round(amount / 1000)} t.kr.`;
  }
  return formatDkk(amount);
}

/**
 * Formats a percentage in Danish style with space before % (e.g. "-11 %", "14 %").
 */
export function formatPct(pct: number): string {
  const rounded = Math.round(pct);
  return `${rounded} %`;
}

/**
 * Formats a positive or negative savings percentage with a leading minus sign: "-11 %".
 */
export function formatSavingsPct(pct: number): string {
  const rounded = Math.round(Math.abs(pct));
  return `-${rounded} %`;
}

/**
 * Formats a Danish number with comma decimals and dot thousands separators.
 */
export function formatNumberDa(value: number, maxFractionDigits = 1): string {
  return new Intl.NumberFormat('da-DK', {
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

const BILTORVET_BRAND_SLUGS: Record<string, string> = {
  volkswagen: 'vw',
  vw: 'vw',
  'mercedes-benz': 'mercedes-benz',
  mercedes: 'mercedes-benz',
  skoda: 'skoda',
  škoda: 'skoda',
  citroen: 'citroen',
  citroën: 'citroen',
  'mg motor': 'mg',
};

function slugifySegment(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'oe')
    .replace(/å/g, 'aa')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const FUEL_HINT_DA: Partial<Record<FuelType, string>> = {
  el: 'el',
  phev: 'plug-in hybrid',
  hybrid: 'hybrid',
  diesel: 'diesel',
};

/**
 * Builds a clean Bilbasen search URL for real Danish listings (no scraping).
 */
export function buildBilbasenUrl(
  car: CarTrim,
  marketMode: MarketMode = 'both',
): string {
  const query =
    car.searchQueryOverrides?.bilbasen?.trim() ||
    `${car.brand} ${car.model}`.trim();

  const params = new URLSearchParams({
    includeengroscvr: 'false',
    free: query,
  });

  if (marketMode === 'new') {
    const minNewYear = Math.max(car.year - 1, 2024);
    params.set('yearfrom', String(minNewYear));
  } else if (marketMode === 'used') {
    params.set('yearfrom', String(Math.max(car.year - 3, 2021)));
  }

  return `https://www.bilbasen.dk/brugt/bil?${params.toString()}`;
}

/**
 * Builds a clean Biltorvet brand/model URL for real Danish dealer listings.
 */
export function buildBiltorvetUrl(
  car: CarTrim,
  marketMode: MarketMode = 'both',
): string {
  if (car.searchQueryOverrides?.biltorvet?.trim()) {
    const override = car.searchQueryOverrides.biltorvet.trim();
    if (override.startsWith('http://') || override.startsWith('https://')) {
      return override;
    }
    const cleanPath = override.replace(/^\/+/, '');
    if (cleanPath.includes('/')) {
      return `https://www.biltorvet.dk/${cleanPath}`;
    }
  }

  const brandKey = car.brand.trim().toLowerCase();
  const brandSlug =
    BILTORVET_BRAND_SLUGS[brandKey] ?? slugifySegment(car.brand);
  const modelSlug = slugifySegment(car.model);

  const base = `https://www.biltorvet.dk/${brandSlug}/${modelSlug}`;
  if (marketMode === 'new') {
    return `${base}?ny=true`;
  }
  return base;
}

/**
 * Builds a Google Denmark search URL targeting the official Danish importer / price list.
 */
export function buildDanishImporterSearchUrl(
  car: CarTrim,
  marketMode: MarketMode = 'both',
): string {
  const fuelHint = FUEL_HINT_DA[car.fuelType];
  const marketHint = marketMode === 'used' ? 'brugt pris danmark' : 'pris udstyr danmark';
  const parts = [
    car.brand,
    car.model,
    car.trim,
    fuelHint && !car.model.toLowerCase().includes(fuelHint) ? fuelHint : null,
    marketHint,
  ].filter(Boolean);

  const params = new URLSearchParams({
    q: parts.join(' '),
  });

  return `https://www.google.dk/search?${params.toString()}`;
}

export interface CarExternalLinks {
  bilbasenUrl: string;
  biltorvetUrl: string;
  importerUrl: string;
}

export function getCarExternalLinks(
  car: CarTrim,
  marketMode: MarketMode = 'both',
): CarExternalLinks {
  return {
    bilbasenUrl: buildBilbasenUrl(car, marketMode),
    biltorvetUrl: buildBiltorvetUrl(car, marketMode),
    importerUrl: buildDanishImporterSearchUrl(car, marketMode),
  };
}
