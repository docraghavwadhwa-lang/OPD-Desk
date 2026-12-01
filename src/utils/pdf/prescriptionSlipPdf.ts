import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DoctorHeader } from '../../types/doctor';
import { PatientDetails } from '../../types/patient';
import { MedicationItem } from '../../types/prescription';
import { AdviceDetails } from '../../types';
import {
  A4_HEIGHT,
  MARGIN_LEFT,
  MARGIN_RIGHT,
  CONTENT_WIDTH,
  COLOR_PRIMARY,
  COLOR_CHARCOAL,
  COLOR_SLATE_600,
  COLOR_SLATE_500,
  COLOR_HAIRLINE,
  COLOR_STRIP_BG,
  drawHeader,
  drawPatientBanner,
  drawSectionHeader,
  drawDoctorSignatureBox,
  drawFooter,
} from './pdfBase';
import { BILINGUAL_ADVICE_PRESETS, TIMING_TRANSLATIONS } from '../../data/bilingualAdvice';

export const generatePrescriptionSlipPdf = (
  doctorHeader: DoctorHeader,
  patient: PatientDetails,
  medications: MedicationItem[],
  advice: AdviceDetails
): jsPDF => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const checkPageBreak = (neededHeight: number): void => {
    if (currentY + neededHeight > A4_HEIGHT - 38) {
      doc.addPage();
      currentY = drawHeader(doc, doctorHeader, 'PRESCRIPTION SLIP', patient.visitDate, patient.visitTime);
      currentY = drawPatientBanner(doc, patient, currentY);
    }
  };

  // 1. Header & Patient Strip
  let currentY = drawHeader(doc, doctorHeader, 'PRESCRIPTION SLIP', patient.visitDate, patient.visitTime);
  currentY = drawPatientBanner(doc, patient, currentY);

  // 2. Prescribed Medications Table (Without Serial Numbers)
  currentY = drawSectionHeader(doc, 'Medications to Dispense (Rx)', currentY);

  const tableBody = medications.map((m) => {
    const drugCol = m.brandName ? `${m.genericName}\n(Brand: ${m.brandName.toUpperCase()})` : m.genericName;
    const formStr = m.strength ? `${m.dosageForm} ${m.strength}` : m.dosageForm;
    const timingHin = advice.isBilingual && TIMING_TRANSLATIONS[m.timing]
      ? `\n${TIMING_TRANSLATIONS[m.timing]}`
      : '';
    const freqCol = `${m.frequency} • ${m.timing}${timingHin}`;

    return [
      drugCol,
      formStr,
      freqCol,
      m.duration,
      m.totalQuantity,
    ];
  });

  autoTable(doc, {
    startY: currentY,
    head: [['Generic Medicine (CAPITALS)', 'Dosage Form', 'Frequency & Timing', 'Duration', 'Total Qty']],
    body: tableBody.length > 0 ? tableBody : [['No medications prescribed.', '', '', '', '']],
    theme: 'plain',
    margin: { left: MARGIN_LEFT, right: MARGIN_RIGHT },
    styles: {
      fontSize: 8,
      cellPadding: 2.2,
      textColor: [...COLOR_CHARCOAL],
      lineColor: [...COLOR_HAIRLINE],
      lineWidth: 0.15,
    },
    headStyles: {
      fillColor: [...COLOR_STRIP_BG],
      textColor: [...COLOR_PRIMARY],
      fontStyle: 'bold',
      fontSize: 8,
    },
    columnStyles: {
      0: { cellWidth: 58, fontStyle: 'bold' },
      1: { cellWidth: 32 },
      2: { cellWidth: 46 },
      3: { cellWidth: 23 },
      4: { cellWidth: 23, halign: 'right', fontStyle: 'bold' },
    },
    didDrawPage: () => {},
  });

  currentY = (doc as any).lastAutoTable.finalY + 5;

  // 3. Advice & Follow-Up Instructions
  const selectedAdvice = (advice.generalAdvice || [])
    .map((id) => BILINGUAL_ADVICE_PRESETS.find((p) => p.id === id))
    .filter(Boolean);

  const selectedRedFlags = (advice.redFlags || [])
    .map((id) => BILINGUAL_ADVICE_PRESETS.find((p) => p.id === id))
    .filter(Boolean);

  if (selectedAdvice.length > 0 || selectedRedFlags.length > 0 || advice.customAdvice || advice.followUp) {
    checkPageBreak(25);
    currentY = drawSectionHeader(doc, 'Patient Instructions & Follow-Up', currentY);

    selectedAdvice.forEach((item) => {
      checkPageBreak(8);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...COLOR_CHARCOAL);
      doc.text(`• ${item!.english}`, MARGIN_LEFT + 2, currentY);
      currentY += 3.5;

      if (advice.isBilingual && item!.hindi) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7);
        doc.setTextColor(...COLOR_PRIMARY);
        doc.text(item!.hindi, MARGIN_LEFT + 5, currentY);
        currentY += 3.5;
      }
    });

    if (advice.customAdvice) {
      checkPageBreak(6);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...COLOR_CHARCOAL);
      doc.text(`• ${advice.customAdvice}`, MARGIN_LEFT + 2, currentY);
      currentY += 4;
    }

    selectedRedFlags.forEach((item) => {
      checkPageBreak(8);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...COLOR_PRIMARY);
      doc.text(`• ${item!.english}`, MARGIN_LEFT + 2, currentY);
      currentY += 3.5;

      if (advice.isBilingual && item!.hindi) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7);
        doc.setTextColor(...COLOR_PRIMARY);
        doc.text(item!.hindi, MARGIN_LEFT + 6, currentY);
        currentY += 3.5;
      }
    });

    if (advice.followUp) {
      checkPageBreak(8);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...COLOR_PRIMARY);
      doc.text(`Review / Follow-Up: ${advice.followUp}`, MARGIN_LEFT + 2, currentY);
      currentY += 5;
    }
  }

  // 4. Clean Physical Signature Line (Anchored near bottom right)
  drawDoctorSignatureBox(doc, doctorHeader, currentY + 6);
  drawFooter(doc, doctorHeader);

  return doc;
};
