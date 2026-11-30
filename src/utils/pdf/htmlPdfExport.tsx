import html2canvas from 'html2canvas';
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
 * Because it captures the browser's rendered DOM, complex fonts like
 * Noto Sans Devanagari (Hindi) and modern styles render with 100% fidelity.
 */
export const exportHtmlToPdf = async (
  element: HTMLElement,
  filename?: string
): Promise<jsPDF> => {
  // Ensure all fonts including Noto Sans Devanagari are loaded
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const canvas = await html2canvas(element, {
    scale: 3, // 300 DPI high-definition razor-sharp rendering
    useCORS: true,
    logging: false,
    backgroundColor: '#ffffff',
    windowWidth: 1200,
  });

  // Lossless PNG: eliminates all JPEG compression blur, ringing artifacts and edge distortion
  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const imgWidth = 210; // A4 width in mm
  const pageHeight = 297; // A4 height in mm
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  // Single page fit with proportional aspect ratio preservation
  if (imgHeight <= pageHeight) {
    pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight, undefined, 'FAST');
  } else if (imgHeight <= pageHeight + 18) {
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
 * component and exports it to PDF with complete Devanagari Unicode font fidelity.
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

  // Create clean in-viewport container with opacity 0 to guarantee full subpixel antialiasing and true font metrics
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.top = '0';
  container.style.left = '0';
  container.style.width = '210mm';
  container.style.backgroundColor = '#ffffff';
  container.style.zIndex = '-9999';
  container.style.opacity = '0';
  container.style.pointerEvents = 'none';
  document.body.appendChild(container);

  try {
    const root = createRoot(container);
    await new Promise<void>((resolve) => {
      root.render(
        <div style={{ width: '210mm', backgroundColor: '#ffffff' }}>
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
      // Allow DOM mount, style computation and font layout cycle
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
