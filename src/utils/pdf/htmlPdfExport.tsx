import { toPng } from 'html-to-image';
import jsPDF from 'jspdf';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { A4DocumentTemplate, A4DocType } from '../../components/preview/A4DocumentTemplate';
import { DoctorHeader } from '../../types/doctor';
import { PatientDetails } from '../../types/patient';
import { ClinicalWorkflowState } from '../../types/clinical';
import { MedicationItem } from '../../types/prescription';
import { LabOrderItem } from '../../types/labs';
import { AdviceDetails } from '../../types';

export interface ExportA4DocumentProps {
  type: A4DocType;
  doctorHeader: DoctorHeader;
  patient: PatientDetails;
  clinical: ClinicalWorkflowState;
  medications: MedicationItem[];
  labOrders: LabOrderItem[];
  advice: AdviceDetails;
  filename?: string;
}

/**
 * Filtered style properties list that excludes bounding box height properties
 * and grid row constraints so containers adapt dynamically to multi-line text and rows.
 */
const getSafeStyleProperties = (): string[] => {
  if (typeof window === 'undefined') return [];
  const excluded = new Set([
    'height',
    'min-height',
    'max-height',
    'block-size',
    'min-block-size',
    'max-block-size',
    'grid-template-rows',
    'grid-auto-rows',
    'grid-row-start',
    'grid-row-end',
    'grid-row',
    'row-gap',
  ]);
  return Array.from(window.getComputedStyle(document.documentElement)).filter(
    (prop) => !excluded.has(prop)
  );
};

interface PageSlice {
  startY: number;
  endY: number;
  sliceHeight: number;
}

interface ForbiddenZone {
  top: number;
  bottom: number;
  description?: string;
}

/**
 * Exports an authentic DOM element (rendered with A4DocumentTemplate)
 * directly to a crisp, print-ready A4 PDF with multi-page support.
 * - Enforces break-after: avoid on section headings to eliminate orphaned headings.
 * - Enforces break-inside: avoid on compact blocks, cards, and rows.
 * - Detects safe white-space cut points between cards and rows to prevent awkward slicing.
 * - Ensures a consistent, beautiful footer appears on EVERY page without page numbers or app branding.
 * - Never forces single-page squishing when content requires 2+ pages.
 */
export const exportHtmlToPdf = async (
  element: HTMLElement,
  filename?: string,
  docTypeTitle: string = 'OPD visit sheet'
): Promise<jsPDF> => {
  // Ensure all fonts including Noto Sans Devanagari and Plus Jakarta Sans are loaded
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  // Measure DOM layout boundaries before capture to detect headings and compact blocks.
  const rootRect = element.getBoundingClientRect();
  const rootTop = rootRect.top;
  const rootWidth = rootRect.width || element.offsetWidth || 793.7;

  const rawIntervals: ForbiddenZone[] = [];
  const headingEls = Array.from(element.querySelectorAll('.a4-section-heading')) as HTMLElement[];
  const adviceBlocks = Array.from(element.querySelectorAll('.a4-advice-block')) as HTMLElement[];
  const maxCompactBlockHeight = rootWidth * ((297 - 18 - 8) / 210);
  const compactAdviceBlocks = adviceBlocks.filter((block) => block.getBoundingClientRect().height <= maxCompactBlockHeight);
  const avoidEls = Array.from(element.querySelectorAll('.a4-avoid-break-inside')) as HTMLElement[];

  // Keep each heading together with the first real content block that follows it.
  for (const h of headingEls) {
    const containingAdviceBlock = h.closest('.a4-advice-block') as HTMLElement | null;
    if (containingAdviceBlock && compactAdviceBlocks.includes(containingAdviceBlock)) continue;

    const hRect = h.getBoundingClientRect();
    const hTop = hRect.top - rootTop;
    const hBottom = hRect.bottom - rootTop;
    const headingText = h.textContent?.trim().slice(0, 40) ?? 'Section heading';

    let firstBlock: HTMLElement | null = null;
    let sibling = h.nextElementSibling as HTMLElement | null;
    while (sibling && !firstBlock) {
      if (sibling.classList.contains('a4-avoid-break-inside')) {
        firstBlock = sibling;
        break;
      }
      firstBlock = sibling.querySelector('.a4-avoid-break-inside') as HTMLElement | null;
      sibling = sibling.nextElementSibling as HTMLElement | null;
    }

    const firstRect = firstBlock?.getBoundingClientRect();
    const groupBottom = firstRect ? firstRect.bottom - rootTop : hBottom + 24;
    rawIntervals.push({
      // Include a small visual safety margin because font glyphs can paint outside the heading box.
      top: Math.max(0, hTop - 16),
      bottom: Math.max(hBottom, groupBottom) + 8,
      description: `Heading + first item: ${headingText}`,
    });
  }

  // Keep short advice sections intact with their heading and follow-up callout; long lists can flow.
  for (const block of compactAdviceBlocks) {
    const rect = block.getBoundingClientRect();
    rawIntervals.push({
      // Keep painted glyphs above the DOM text box from appearing as an orphan.
      top: Math.max(0, rect.top - rootTop - 12),
      bottom: rect.bottom - rootTop + 8,
      description: 'Compact advice and follow-up section',
    });
  }

  // Keep compact cards and individual rows intact, but let long lists flow between items.
  for (const block of avoidEls) {
    const rect = block.getBoundingClientRect();
    const top = rect.top - rootTop;
    const bottom = rect.bottom - rootTop;
    if (bottom > top + 2) {
      rawIntervals.push({ top, bottom, description: `Block: ${block.className.slice(0, 30)}` });
    }
  }

  // Register closing wrapper (final content + doctor signature) as a unified forbidden zone
  // to strictly prevent the doctor signature from ever landing alone on a new page.
  const closingWrappers = Array.from(element.querySelectorAll('.a4-closing-wrapper')) as HTMLElement[];
  for (const block of closingWrappers) {
    const rect = block.getBoundingClientRect();
    const top = rect.top - rootTop;
    const bottom = rect.bottom - rootTop;
    if (bottom > top + 10) {
      rawIntervals.push({
        top: Math.max(0, top - 8),
        bottom: bottom + 4,
        description: 'Closing content + doctor signature wrapper',
      });
    }
  }

  // Check if content exceeds single page (~1123px at 96 DPI / 297mm)
  // If multi-page, hide the inline DOM footer during capture so we can place
  // the repeating footer dynamically at the bottom of every page.
  const isMultiPageContent = element.scrollHeight > 1140;
  const inlineFooter = element.querySelector('.a4-document-footer') as HTMLElement | null;

  if (isMultiPageContent && inlineFooter) {
    inlineFooter.style.display = 'none';
  }

  let imgData: string;
  try {
    const safeProps = getSafeStyleProperties();
    imgData = await toPng(element, {
      pixelRatio: 3,
      backgroundColor: '#ffffff',
      cacheBust: true,
      ...(safeProps.length > 0 ? { includeStyleProperties: safeProps } : {}),
    });
  } finally {
    if (isMultiPageContent && inlineFooter) {
      inlineFooter.style.display = '';
    }
  }

  // Load rendered capture image
  const img = new Image();
  img.src = imgData;
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = reject;
  });

  const imgWidth = img.naturalWidth;
  const imgHeight = img.naturalHeight;

  // A4 aspect ratio: height / width = 297 / 210 = 1.4142857
  const pageHeightPx = Math.round(imgWidth * (297 / 210));
  const pxPerMm = imgWidth / 210;
  const scale = imgWidth / rootWidth;

  // 1. Single Page Document: Content fits completely on 1 page
  if (imgHeight <= pageHeightPx) {
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const renderedHeightMm = (imgHeight * 210) / imgWidth;
    pdf.addImage(imgData, 'PNG', 0, 0, 210, renderedHeightMm, undefined, 'FAST');

    if (filename) {
      pdf.save(filename);
    }
    return pdf;
  }

  // 2. Multi-Page Document: Intelligent White-Space Page Slicing
  // Scale forbidden cut intervals into raster coordinates.
  const forbiddenZones: ForbiddenZone[] = rawIntervals
    .map((zone) => ({
      top: Math.floor(zone.top * scale),
      bottom: Math.ceil(zone.bottom * scale),
      description: zone.description,
    }))
    .sort((a, b) => a.top - b.top);

  const isYInForbiddenZone = (y: number): boolean => {
    return forbiddenZones.some((z) => y >= z.top && y < z.bottom);
  };

  const sourceCanvas = document.createElement('canvas');
  sourceCanvas.width = imgWidth;
  sourceCanvas.height = imgHeight;
  const sourceCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  if (!sourceCtx) {
    throw new Error('Canvas 2D context not available');
  }
  sourceCtx.drawImage(img, 0, 0);

  // Reserved space at bottom of each page for repeating footer (18mm)
  const reservedFooterPx = Math.round(18 * pxPerMm);
  // Top margin on subsequent pages (8mm)
  const topMarginPx = Math.round(8 * pxPerMm);

  // Helper to determine if a scan line is clean white/near-white space
  const marginCheck = Math.round(imgWidth * 0.05);
  const checkWidth = imgWidth - marginCheck * 2;

  const isRowCleanWhite = (y: number): boolean => {
    if (y < 0 || y >= imgHeight) return true;
    const rowData = sourceCtx.getImageData(marginCheck, y, checkWidth, 1).data;
    // Check every 4th pixel for speed and precision
    for (let i = 0; i < rowData.length; i += 16) {
      const r = rowData[i];
      const g = rowData[i + 1];
      const b = rowData[i + 2];
      // Light tint #f1fbfd has r=241, g=251, b=253.
      // Pure gap between cards/rows is white (r>252, g>252, b>252).
      if (r < 252 || g < 252 || b < 252) {
        return false;
      }
    }
    return true;
  };

  // Calculate slice boundaries respecting section cohesion and avoided breaks
  const slices: PageSlice[] = [];
  let currentY = 0;

  while (currentY < imgHeight) {
    const isFirstPage = slices.length === 0;
    const availableHeightPx = isFirstPage
      ? pageHeightPx - reservedFooterPx
      : pageHeightPx - topMarginPx - reservedFooterPx;

    // Remaining content fits on this final page
    if (currentY + availableHeightPx >= imgHeight) {
      slices.push({
        startY: currentY,
        endY: imgHeight,
        sliceHeight: imgHeight - currentY,
      });
      break;
    }

    const targetCutY = currentY + availableHeightPx;
    let maxAllowedCutY = targetCutY;

    // If targetCutY lands inside any forbidden zone (e.g. closing wrapper with advice + signature,
    // immediately after an orphaned heading, or inside a table row/item),
    // adjust maxAllowedCutY to start BEFORE the earliest matching forbidden zone.
    let earliestForbiddenTop = targetCutY;
    for (const z of forbiddenZones) {
      if (targetCutY >= z.top && targetCutY < z.bottom) {
        if (z.top < earliestForbiddenTop) {
          earliestForbiddenTop = z.top;
        }
      }
    }
    if (earliestForbiddenTop < targetCutY && earliestForbiddenTop > currentY + Math.round(20 * pxPerMm)) {
      maxAllowedCutY = earliestForbiddenTop;
    }

    // Search upwards from maxAllowedCutY looking for a clean white gap between sections/rows
    const minSearchY = currentY + Math.round(availableHeightPx * 0.45);
    let bestCutY = maxAllowedCutY;
    let foundWhite = false;

    // 1. Scan backwards looking for a clean white gap strictly OUTSIDE forbidden zones
    for (let y = maxAllowedCutY; y >= minSearchY; y--) {
      if (isYInForbiddenZone(y)) {
        continue;
      }
      if (isRowCleanWhite(y)) {
        bestCutY = y;
        foundWhite = true;
        break;
      }
    }

    // 2. Secondary search if no 100% white line outside forbidden zones was found:
    // pick line with fewest non-white pixels outside forbidden zones
    if (!foundWhite) {
      let minDarkPixels = Infinity;
      for (let y = maxAllowedCutY; y >= minSearchY; y -= 2) {
        if (isYInForbiddenZone(y)) {
          continue;
        }
        const rowData = sourceCtx.getImageData(marginCheck, y, checkWidth, 1).data;
        let darkCount = 0;
        for (let i = 0; i < rowData.length; i += 16) {
          if (rowData[i] < 248 || rowData[i + 1] < 248 || rowData[i + 2] < 248) {
            darkCount++;
          }
        }
        if (darkCount < minDarkPixels) {
          minDarkPixels = darkCount;
          bestCutY = y;
          if (darkCount === 0) break;
        }
      }
    }

    // Safety fallback: if bestCutY did not advance sufficiently, force advance
    if (bestCutY <= currentY + Math.round(20 * pxPerMm)) {
      bestCutY = targetCutY;
    }

    slices.push({
      startY: currentY,
      endY: bestCutY,
      sliceHeight: bestCutY - currentY,
    });
    currentY = bestCutY;
  }

  const totalPages = slices.length;
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  // Render each slice onto an authentic 210mm x 297mm page with repeating footer
  for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
    const slice = slices[pageIdx];
    const isFirstPage = pageIdx === 0;

    const pageCanvas = document.createElement('canvas');
    pageCanvas.width = imgWidth;
    pageCanvas.height = pageHeightPx;
    const pageCtx = pageCanvas.getContext('2d');
    if (!pageCtx) continue;

    // Crisp white background
    pageCtx.fillStyle = '#ffffff';
    pageCtx.fillRect(0, 0, imgWidth, pageHeightPx);

    // Draw content slice
    const destY = isFirstPage ? 0 : topMarginPx;
    pageCtx.drawImage(
      sourceCanvas,
      0,
      slice.startY,
      imgWidth,
      slice.sliceHeight,
      0,
      destY,
      imgWidth,
      slice.sliceHeight
    );

    // Draw repeating consistent footer at bottom of EVERY page
    const footerY = pageHeightPx - Math.round(8 * pxPerMm);
    const lineY = footerY - Math.round(5 * pxPerMm);

    // Subtle hairline divider rule (#013c44 at 20% opacity)
    pageCtx.strokeStyle = '#013c44';
    pageCtx.globalAlpha = 0.2;
    pageCtx.lineWidth = Math.max(1, Math.round(pxPerMm * 0.25));
    pageCtx.beginPath();
    pageCtx.moveTo(Math.round(10 * pxPerMm), lineY);
    pageCtx.lineTo(imgWidth - Math.round(10 * pxPerMm), lineY);
    pageCtx.stroke();
    pageCtx.globalAlpha = 1.0;

    // Centered footer text with NO page numbers and NO app/system name per requirements
    pageCtx.fillStyle = '#64748b';
    const fontSizePx = Math.round(pxPerMm * 2.8); // approx 8.5pt font
    pageCtx.font = `500 ${fontSizePx}px 'Plus Jakarta Sans', 'Inter', -apple-system, sans-serif`;
    pageCtx.textAlign = 'center';
    pageCtx.textBaseline = 'middle';

    const footerText = `Please bring this ${docTypeTitle} on your follow-up`;
    pageCtx.fillText(footerText, imgWidth / 2, footerY);

    const pagePng = pageCanvas.toDataURL('image/png');
    if (pageIdx > 0) {
      pdf.addPage();
    }
    pdf.addImage(pagePng, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  }

  if (filename) {
    pdf.save(filename);
  }
  return pdf;
};

/**
 * Renders any A4 document type offscreen using the authentic A4DocumentTemplate
 * component and exports it to PDF with complete Devanagari Unicode and layout fidelity.
 */
export const exportA4Document = async ({
  type,
  doctorHeader,
  patient,
  clinical,
  medications,
  labOrders,
  advice,
  filename,
}: ExportA4DocumentProps): Promise<jsPDF> => {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const container = document.createElement('div');
  container.style.position = 'absolute';
  container.style.top = '0';
  container.style.left = '-99999px';
  container.style.width = '793.7px';
  container.style.minWidth = '793.7px';
  container.style.maxWidth = '793.7px';
  container.style.boxSizing = 'border-box';
  container.style.backgroundColor = '#ffffff';
  container.style.pointerEvents = 'none';
  document.body.appendChild(container);

  try {
    const root = createRoot(container);
    await new Promise<void>((resolve) => {
      root.render(
        <div style={{ width: '793.7px', minWidth: '793.7px', maxWidth: '793.7px', boxSizing: 'border-box', backgroundColor: '#ffffff' }}>
          <A4DocumentTemplate
            type={type}
            doctorHeader={doctorHeader}
            patient={patient}
            clinical={clinical}
            medications={medications}
            labOrders={labOrders}
            advice={advice}
          />
        </div>
      );
      setTimeout(resolve, 250);
    });

    const targetEl = (container.firstElementChild as HTMLElement) || container;
    const docTypeTitle = type === 'prescription' ? 'prescription slip' : 'OPD visit sheet';
    const pdf = await exportHtmlToPdf(targetEl, filename, docTypeTitle);

    root.unmount();
    return pdf;
  } finally {
    if (container.parentNode) {
      container.parentNode.removeChild(container);
    }
  }
};

/**
 * Renders any A4 document type to an ultra-high-resolution (300 DPI) lossless PNG data URL.
 */
export const exportA4DocumentToPng = async ({
  type,
  doctorHeader,
  patient,
  clinical,
  medications,
  labOrders,
  advice,
}: ExportA4DocumentProps): Promise<{ dataUrl: string; width: number; height: number; blob: Blob }> => {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const container = document.createElement('div');
  container.style.position = 'absolute';
  container.style.top = '0';
  container.style.left = '-99999px';
  container.style.width = '793.7px';
  container.style.minWidth = '793.7px';
  container.style.maxWidth = '793.7px';
  container.style.boxSizing = 'border-box';
  container.style.backgroundColor = '#ffffff';
  container.style.pointerEvents = 'none';
  document.body.appendChild(container);

  try {
    const root = createRoot(container);
    await new Promise<void>((resolve) => {
      root.render(
        <div style={{ width: '793.7px', minWidth: '793.7px', maxWidth: '793.7px', boxSizing: 'border-box', backgroundColor: '#ffffff' }}>
          <A4DocumentTemplate
            type={type}
            doctorHeader={doctorHeader}
            patient={patient}
            clinical={clinical}
            medications={medications}
            labOrders={labOrders}
            advice={advice}
          />
        </div>
      );
      setTimeout(resolve, 250);
    });

    const targetEl = (container.firstElementChild as HTMLElement) || container;
    const safeProps = getSafeStyleProperties();
    const dataUrl = await toPng(targetEl, {
      pixelRatio: 3,
      backgroundColor: '#ffffff',
      cacheBust: true,
      ...(safeProps.length > 0 ? { includeStyleProperties: safeProps } : {}),
    });

    const img = new Image();
    img.src = dataUrl;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = reject;
    });

    const blob = await new Promise<Blob>((resolve) => {
      fetch(dataUrl)
        .then((res) => res.blob())
        .then((b) => resolve(b))
        .catch(() => resolve(new Blob([], { type: 'image/png' })));
    });

    root.unmount();

    return {
      dataUrl,
      width: img.naturalWidth,
      height: img.naturalHeight,
      blob,
    };
  } finally {
    if (container.parentNode) {
      container.parentNode.removeChild(container);
    }
  }
};
