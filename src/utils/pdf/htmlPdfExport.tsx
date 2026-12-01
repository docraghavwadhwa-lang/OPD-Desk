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

/**
 * Exports an authentic DOM element (rendered with A4DocumentTemplate)
 * directly to a crisp, print-ready A4 PDF with multi-page support.
 * - Detects safe white-space cut points between cards and rows to prevent awkward slicing.
 * - Ensures a consistent, beautiful footer appears on EVERY page.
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
  const sourceCanvas = document.createElement('canvas');
  sourceCanvas.width = imgWidth;
  sourceCanvas.height = imgHeight;
  const sourceCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  if (!sourceCtx) {
    throw new Error('Canvas 2D context not available');
  }
  sourceCtx.drawImage(img, 0, 0);

  // Reserved space at bottom of each page for repeating footer
  const reservedFooterPx = Math.round(18 * pxPerMm);
  // Top margin on subsequent pages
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

  // Calculate slice boundaries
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
    // Search upwards by up to ~25% of available page height
    const minSearchY = currentY + Math.round(availableHeightPx * 0.75);

    let bestCutY = targetCutY;
    let foundWhite = false;

    // Scan backwards from targetCutY looking for a clean white gap between sections/rows
    for (let y = targetCutY; y >= minSearchY; y--) {
      if (isRowCleanWhite(y)) {
        bestCutY = y;
        foundWhite = true;
        break;
      }
    }

    // Fallback if no 100% white line was found: pick line with fewest non-white pixels
    if (!foundWhite) {
      let minDarkPixels = Infinity;
      for (let y = targetCutY; y >= minSearchY; y -= 2) {
        const rowData = sourceCtx.getImageData(marginCheck, y, checkWidth, 1).data;
        let darkCount = 0;
        for (let i = 0; i < rowData.length; i += 16) {
          if (rowData[i] < 245 || rowData[i + 1] < 245 || rowData[i + 2] < 245) {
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

    // Centered footer text with page indicator
    pageCtx.fillStyle = '#64748b';
    const fontSizePx = Math.round(pxPerMm * 2.8); // approx 8.5pt font
    pageCtx.font = `500 ${fontSizePx}px 'Plus Jakarta Sans', 'Inter', -apple-system, sans-serif`;
    pageCtx.textAlign = 'center';
    pageCtx.textBaseline = 'middle';

    const footerText = `Please bring this ${docTypeTitle} on your follow-up`;
    const pageNumberText = totalPages > 1 ? `  •  Page ${pageIdx + 1} of ${totalPages}` : '';
    pageCtx.fillText(`${footerText}${pageNumberText}`, imgWidth / 2, footerY);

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
