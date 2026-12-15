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

/**
 * Formats a Danish criterion short label for inline lowercase sentence usage
 * WITHOUT mangling acronyms or proper nouns (WLTP, HUD, V2L, ISOFIX, DC, AC,
 * AWD, LED, Euro NCAP, Apple CarPlay, Android Auto, 360°).
 */
export function formatCriterionInlineDa(label: string): string {
  const trimmed = label.trim();
  if (!trimmed) return '';
  if (
    /^[A-ZÆØÅ]{2,}/.test(trimmed) ||
    /^(Euro|Apple|Android|Matrix|Head-up|Trådløs CarPlay|360°|0–100)/i.test(trimmed)
  ) {
    // Preserve leading acronyms/proper nouns; lowercase only generic leading Danish words
    if (/^(Trådløs CarPlay|Matrix LED|Head-up display)/i.test(trimmed)) {
      return trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
    }
    return trimmed;
  }
  return trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
}

const BILBASEN_BRAND_NAMES: Record<string, string> = {
  volkswagen: 'VW',
  vw: 'VW',
  skoda: 'Skoda',
  škoda: 'Skoda',
  citroen: 'Citroen',
  citroën: 'Citroen',
  'mg motor': 'MG',
  'mercedes-benz': 'Mercedes',
};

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
  mg: 'mg',
};

function stripDiacriticsPreserveAscii(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/æ/gi, 'ae')
    .replace(/ø/gi, 'oe')
    .replace(/å/gi, 'aa');
}

function slugifySegment(raw: string, preserveDots = false): string {
  const cleaned = stripDiacriticsPreserveAscii(raw).toLowerCase();
  const pattern = preserveDots ? /[^a-z0-9.]+/g : /[^a-z0-9]+/g;
  return cleaned.replace(pattern, '-').replace(/^-+|-+$/g, '');
}

/**
 * Strips Danish/marketing body & powertrain suffixes that break Bilbasen free-text
 * or Biltorvet canonical model slugs (e.g. "Octavia Combi" -> "Octavia",
 * "Focus Stationcar" -> "Focus", "Explorer EV" -> "Explorer", "5 E-Tech" -> "5").
 */
function cleanBaseModelName(brand: string, model: string, trim: string): string {
  const normalizedBrand = stripDiacriticsPreserveAscii(brand).trim().toLowerCase();
  const rawModel = stripDiacriticsPreserveAscii(model).trim();

  // Specific Danish portal indexing conventions (verified in docs/audit/04-datakvalitet.md)
  if (normalizedBrand === 'mg' && /^4(\s+electric)?$/i.test(rawModel)) {
    return 'MG4';
  }
  if (normalizedBrand === 'bmw' && /^3-serie/i.test(rawModel)) {
    const phevMatch = trim.match(/\b(3\d{2}[de]?)\b/i);
    if (phevMatch?.[1]) {
      return phevMatch[1].toLowerCase();
    }
    return '3-serie';
  }

  const stripped = rawModel
    .replace(/\bTouring\s+Sports\b/gi, '')
    .replace(/\bStationcar\b/gi, '')
    .replace(/\bTouring\b/gi, '')
    .replace(/\bTourer\b/gi, '')
    .replace(/\bCombi\b/gi, '')
    .replace(/\bVariant\b/gi, '')
    .replace(/\bAvant\b/gi, '')
    .replace(/\bSW\b/g, '')
    .replace(/\bE-Tech\b/gi, '')
    .replace(/\bElectric\b/gi, '')
    .replace(/\bEV\b/g, '')
    .replace(/\bStepway\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  return stripped || rawModel;
}

const FUEL_HINT_DA: Partial<Record<FuelType, string>> = {
  el: 'el',
  phev: 'plug-in hybrid',
  hybrid: 'hybrid',
  diesel: 'diesel',
};

/**
 * Builds a clean Bilbasen search URL for real Danish listings (no scraping).
 * Normalizes VW/Skoda/Citroen & removes non-indexed suffixes per Danish portal rules.
 */
export function buildBilbasenUrl(
  car: CarTrim,
  marketMode: MarketMode = 'both',
): string {
  let query = car.searchQueryOverrides?.bilbasen?.trim();

  if (!query) {
    const brandKey = car.brand.trim().toLowerCase();
    const bilbasenBrand =
      BILBASEN_BRAND_NAMES[brandKey] ?? stripDiacriticsPreserveAscii(car.brand).trim();
    const baseModel = cleanBaseModelName(car.brand, car.model, car.trim);

    // Avoid "MG MG4" duplication
    query = baseModel.toLowerCase().startsWith(bilbasenBrand.toLowerCase())
      ? baseModel
      : `${bilbasenBrand} ${baseModel}`.trim();
  }

  const params = new URLSearchParams({
    includeengroscvr: 'false',
    free: query,
  });

  if (marketMode === 'new') {
    params.set('yearfrom', String(Math.max(car.year, 2025)));
  } else if (marketMode === 'used') {
    params.set('yearfrom', String(Math.max(car.year - 3, 2021)));
  }

  return `https://www.bilbasen.dk/brugt/bil?${params.toString()}`;
}

/**
 * Builds a clean Biltorvet canonical brand/model URL for real Danish dealer listings.
 * Preserves VW ID.3/ID.4/ID.7 dots, strips body/EV suffixes, and omits unverified query flags.
 */
export function buildBiltorvetUrl(
  car: CarTrim,
  _marketMode: MarketMode = 'both',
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

  const baseModel = cleanBaseModelName(car.brand, car.model, car.trim);

  // Biltorvet preserves dots on VW ID.3 / ID.4 / ID.7 and uses id.-buzz
  let modelSlug: string;
  if (brandSlug === 'vw' && /^id\.\s*buzz/i.test(baseModel)) {
    modelSlug = 'id.-buzz';
  } else if (brandSlug === 'vw' && /^id\.\s*\d/i.test(baseModel)) {
    modelSlug = slugifySegment(baseModel, true).replace(/\.+/g, '.');
  } else if (brandSlug === 'mg' && /^mg4$/i.test(baseModel)) {
    modelSlug = 'mg4';
  } else if (brandSlug === 'citroen' && /^e-?c3$/i.test(baseModel)) {
    modelSlug = 'e-c3';
  } else {
    modelSlug = slugifySegment(baseModel, false);
  }

  return `https://www.biltorvet.dk/${brandSlug}/${modelSlug}`;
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
