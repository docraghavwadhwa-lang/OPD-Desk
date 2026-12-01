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
 * Exports an authentic DOM element (rendered with A4DocumentTemplate)
 * directly to a crisp, print-ready A4 PDF.
 * Uses html-to-image (SVG foreignObject) so the browser's native text and layout
 * engine renders all modern fonts, letter-spacing, ligatures, and Hindi Unicode
 * with 100% fidelity identical to the live preview.
 */
// Filtered style properties list that excludes bounding box height properties.
// In WebKit / iOS Safari, sourceStyle.cssText is empty so html-to-image iterates
// all computed style properties. Copying computed 'height', 'min-height', etc.
// stamps hardcoded single-line pixel heights on block containers, which causes
// multi-line text (e.g. wrapped English advice or clinic address) to overflow
// and render directly on top of following sibling elements.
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

export const exportHtmlToPdf = async (
  element: HTMLElement,
  filename?: string
): Promise<jsPDF> => {
  // Ensure all fonts including Noto Sans Devanagari and Plus Jakarta Sans are loaded
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  // Lossless 300 DPI capture using native browser rendering engine
  const safeProps = getSafeStyleProperties();
  const imgData = await toPng(element, {
    pixelRatio: 3,
    backgroundColor: '#ffffff',
    cacheBust: true,
    ...(safeProps.length > 0 ? { includeStyleProperties: safeProps } : {}),
  });

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  // Calculate actual pixel dimensions
  const img = new Image();
  img.src = imgData;
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = reject;
  });

  const imgWidth = 210; // A4 width in mm
  const pageHeight = 297; // A4 height in mm
  const imgHeight = (img.naturalHeight * imgWidth) / img.naturalWidth;

  // Single page fit with proportional aspect ratio preservation
  // If the rendered content is within ~15% of A4 height (up to 342mm),
  // auto-fit to a single page so the prescription/OPD record never leaves
  // an awkward 2-3 lines on a mostly blank second page.
  if (imgHeight <= pageHeight) {
    pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight, undefined, 'FAST');
  } else if (imgHeight <= pageHeight + 45) {
    const scale = pageHeight / imgHeight;
    const scaledWidth = imgWidth * scale;
    const offsetX = (imgWidth - scaledWidth) / 2;
    pdf.addImage(imgData, 'PNG', offsetX, 0, scaledWidth, pageHeight, undefined, 'FAST');
  } else {
    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
    heightLeft -= pageHeight;

    while (heightLeft > 10) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pageHeight;
    }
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

  // Create isolated offscreen container placed outside viewport so there is no visual flicker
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
      // Allow DOM mount and layout cycle
      setTimeout(resolve, 250);
    });

    const targetEl = (container.firstElementChild as HTMLElement) || container;
    const pdf = await exportHtmlToPdf(targetEl, filename);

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
