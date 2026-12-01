/**
 * Obstetric calculation utilities for Antenatal Care (ANC)
 */

/**
 * Calculates Estimated Date of Delivery (EDD) using Naegele's rule:
 * EDD = LMP + 7 days - 3 months + 1 year (equivalent to LMP + 280 days)
 * Supports YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY, or standard date strings.
 */
export const calculateNaegeleEdd = (lmpDateStr: string): string => {
  if (!lmpDateStr || !lmpDateStr.trim()) return '';

  const clean = lmpDateStr.trim();
  let d: Date | null = null;

  // 1. Try ISO: YYYY-MM-DD
  const isoMatch = clean.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (isoMatch) {
    const year = parseInt(isoMatch[1], 10);
    const month = parseInt(isoMatch[2], 10) - 1;
    const day = parseInt(isoMatch[3], 10);
    d = new Date(year, month, day);
  }

  // 2. Try DD/MM/YYYY or DD-MM-YYYY
  if (!d || isNaN(d.getTime())) {
    const dmyMatch = clean.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
    if (dmyMatch) {
      const day = parseInt(dmyMatch[1], 10);
      const month = parseInt(dmyMatch[2], 10) - 1;
      const year = parseInt(dmyMatch[3], 10);
      d = new Date(year, month, day);
    }
  }

  // 3. Fallback to standard Date parse
  if (!d || isNaN(d.getTime())) {
    const parsed = Date.parse(clean);
    if (!isNaN(parsed)) {
      d = new Date(parsed);
    }
  }

  if (!d || isNaN(d.getTime())) return '';

  // Naegele's Rule: Add 1 year, subtract 3 months, add 7 days
  const edd = new Date(d.getFullYear() + 1, d.getMonth() - 3, d.getDate() + 7);

  // Return clean readable format: DD MMM YYYY (e.g. 24 Oct 2027)
  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];
  const dayStr = String(edd.getDate()).padStart(2, '0');
  const monthStr = monthNames[edd.getMonth()];
  const yearStr = edd.getFullYear();

  return `${dayStr} ${monthStr} ${yearStr}`;
};

/**
 * Calculates Period of Gestation (POG) / Gestational Age from LMP
 * Returns e.g. "24 Wks + 3 Days"
 */
export const calculateGestationalAge = (
  lmpDateStr: string,
  asOfDateStr?: string
): string => {
  if (!lmpDateStr || !lmpDateStr.trim()) return '';

  const clean = lmpDateStr.trim();
  let lmp: Date | null = null;

  const isoMatch = clean.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (isoMatch) {
    lmp = new Date(parseInt(isoMatch[1], 10), parseInt(isoMatch[2], 10) - 1, parseInt(isoMatch[3], 10));
  } else {
    const dmyMatch = clean.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
    if (dmyMatch) {
      lmp = new Date(parseInt(dmyMatch[3], 10), parseInt(dmyMatch[2], 10) - 1, parseInt(dmyMatch[1], 10));
    } else {
      const p = Date.parse(clean);
      if (!isNaN(p)) lmp = new Date(p);
    }
  }

  if (!lmp || isNaN(lmp.getTime())) return '';

  const today = asOfDateStr ? new Date(asOfDateStr) : new Date();
  const diffTime = today.getTime() - lmp.getTime();
  if (diffTime < 0) return '';

  const totalDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  const weeks = Math.floor(totalDays / 7);
  const remainingDays = totalDays % 7;

  if (weeks < 1 && remainingDays === 0) return '0 Days';
  if (weeks < 1) return `${remainingDays} Day${remainingDays > 1 ? 's' : ''}`;
  if (remainingDays === 0) return `${weeks} Wks`;
  return `${weeks} Wks + ${remainingDays} D`;
};
