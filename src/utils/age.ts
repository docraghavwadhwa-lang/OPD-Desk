export interface ExactAge {
  years: number;
  months: number;
  days: number;
  formatted: string;
}

/**
 * Calculates exact age relative to the consultation date in years, months, and days.
 * Handles infants and children cleanly when years or months are zero:
 * - 50 Y, 3 M, 12 D
 * - 4 M, 18 D
 * - 12 D
 * - 0 D (Newborn)
 */
export function calculateExactAge(
  dobString?: string,
  referenceDateString?: string
): ExactAge | null {
  if (!dobString || !dobString.trim()) return null;

  // Direct parse YYYY-MM-DD components to prevent UTC/timezone boundary drift
  const parts = dobString.trim().split('-');
  if (parts.length < 3) return null;
  const y1 = parseInt(parts[0], 10);
  const m1 = parseInt(parts[1], 10);
  const d1 = parseInt(parts[2], 10);
  if (isNaN(y1) || isNaN(m1) || isNaN(d1)) return null;

  const now = new Date();
  let y2 = now.getFullYear();
  let m2 = now.getMonth() + 1;
  let d2 = now.getDate();

  if (referenceDateString && referenceDateString.trim()) {
    const refParts = referenceDateString.trim().split('-');
    if (refParts.length >= 3) {
      const ry = parseInt(refParts[0], 10);
      const rm = parseInt(refParts[1], 10);
      const rd = parseInt(refParts[2], 10);
      if (!isNaN(ry) && !isNaN(rm) && !isNaN(rd)) {
        y2 = ry;
        m2 = rm;
        d2 = rd;
      }
    }
  }

  let years = y2 - y1;
  let months = m2 - m1;
  let days = d2 - d1;

  if (days < 0) {
    // Days in previous month of reference date
    const prevMonthDays = new Date(y2, m2 - 1, 0).getDate();
    days += prevMonthDays;
    months -= 1;
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years < 0) {
    // DOB is in the future relative to consultation date
    return { years: 0, months: 0, days: 0, formatted: '0 D' };
  }

  const ageParts: string[] = [];
  if (years > 0) ageParts.push(`${years} Y`);
  if (months > 0) ageParts.push(`${months} M`);
  if (days > 0 || ageParts.length === 0) ageParts.push(`${days} D`);

  const formatted = ageParts.join(', ');

  return { years, months, days, formatted };
}

/**
 * Returns current local time in 24-hour format "HH:MM:SS" including live seconds
 */
export function getCurrentTime24(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

/** Ensures stored and input-ready visit times use 24-hour HH:MM:SS format. */
export function normalizeTime24WithSeconds(timeStr?: string): string {
  if (!timeStr || !timeStr.trim()) return getCurrentTime24();
  const value = timeStr.trim();
  const ampm = value.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (ampm) {
    let hours = parseInt(ampm[1], 10) % 12;
    if (ampm[4].toUpperCase() === 'PM') hours += 12;
    return `${String(hours).padStart(2, '0')}:${ampm[2]}:${ampm[3] || '00'}`;
  }
  const match = value.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return getCurrentTime24();
  return `${String(parseInt(match[1], 10)).padStart(2, '0')}:${match[2]}:${match[3] || '00'}`;
}

/**
 * Formats a 24-hour or existing time string into a clean 12-hour format with seconds e.g. "02:57:45 PM"
 */
export function formatDisplayTime(timeStr?: string): string {
  if (!timeStr || !timeStr.trim()) {
    const now = new Date();
    const hh = now.getHours();
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    const ampm = hh >= 12 ? 'PM' : 'AM';
    const h12 = hh % 12 === 0 ? 12 : hh % 12;
    const hDisplay = String(h12).padStart(2, '0');
    return `${hDisplay}:${mm}:${ss} ${ampm}`;
  }

  const trimmed = timeStr.trim();
  // If it already has AM/PM e.g. "02:57:45 PM" or "02:57 PM"
  const ampmMatch = trimmed.match(/^(.*?)\s*(am|pm)$/i);
  if (ampmMatch) {
    const rawTime = ampmMatch[1].trim();
    const ampm = ampmMatch[2].toUpperCase();
    const parts = rawTime.split(':');
    let h = parseInt(parts[0], 10);
    if (isNaN(h)) return trimmed;
    const m = parts[1] ? parts[1].padStart(2, '0') : '00';
    const s = parts[2] ? parts[2].padStart(2, '0') : '00';
    const hDisplay = String(h).padStart(2, '0');
    return `${hDisplay}:${m}:${s} ${ampm}`;
  }

  // Parse HH:MM or HH:MM:SS
  const parts = trimmed.split(':');
  let h = parseInt(parts[0], 10);
  if (isNaN(h)) return trimmed;
  const m = parts[1] ? parts[1].slice(0, 2).padStart(2, '0') : '00';
  const s = parts[2] ? parts[2].slice(0, 2).padStart(2, '0') : '00';
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  const hDisplay = String(h).padStart(2, '0');
  return `${hDisplay}:${m}:${s} ${ampm}`;
}

/**
 * Calculates approximate DOB (YYYY-01-01) from entered age in years
 */
export function getApproximateDobFromYears(years: number, referenceDateString?: string): string {
  const ref = referenceDateString ? new Date(referenceDateString) : new Date();
  const refYear = isNaN(ref.getFullYear()) ? new Date().getFullYear() : ref.getFullYear();
  const birthYear = Math.max(1900, refYear - Math.max(0, years));
  return `${birthYear}-01-01`;
}
