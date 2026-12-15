import type { CarTrim } from '../types/car';

/**
 * Deterministic Danish integer formatting with `.` thousands separator
 * (locale-independent so formatting never varies across Node/browser ICU builds).
 */
export function formatIntDa(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? '-' : '';
  const digits = Math.abs(rounded).toString();
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}${grouped}`;
}

/**
 * Formats a number in Danish notation (`.` thousands separator, `,` decimal comma).
 */
export function formatNumberDa(value: number, maxDecimals = 1): string {
  if (!Number.isFinite(value)) return '0';
  if (Number.isInteger(value) || maxDecimals <= 0) {
    return formatIntDa(value);
  }
  const factor = 10 ** maxDecimals;
  const rounded = Math.round(value * factor) / factor;
  if (Number.isInteger(rounded)) {
    return formatIntDa(rounded);
  }
  const sign = rounded < 0 ? '-' : '';
  const [intPart = '0', decPart = ''] = Math.abs(rounded).toFixed(maxDecimals).split('.');
  const trimmedDec = decPart.replace(/0+$/, '');
  const groupedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return trimmedDec ? `${sign}${groupedInt},${trimmedDec}` : `${sign}${groupedInt}`;
}

/**
 * Formats DKK amounts in clean Danish style, e.g. `349.900 kr.`.
 */
export function formatDkk(amount: number): string {
  return `${formatIntDa(amount)} kr.`;
}

/**
 * Formats percentages in Danish typographic convention (space before `%`), e.g. `11 %` or `-11 %`.
 */
export function formatPct(pct: number): string {
  return `${Math.round(pct)} %`;
}

/**
 * Formats a car's full Scandinavian display name: `Brand Model Trim`.
 */
export function formatCarName(car: Pick<CarTrim, 'brand' | 'model' | 'trim'>): string {
  return [car.brand, car.model, car.trim].filter(Boolean).join(' ').trim();
}
