import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DoctorHeader } from '../../types/doctor';
import { PatientDetails } from '../../types/patient';
import { MedicationItem } from '../../types/prescription';
import { AdviceDetails } from '../../types';
import { TIMING_TRANSLATIONS, BILINGUAL_ADVICE_PRESETS } from '../../data/bilingualAdvice';
import {
  drawHeader,
  drawPatientBanner,
  drawSectionHeader,
  drawDoctorSignatureBox,
  drawFooter,
  MARGIN_LEFT,
  MARGIN_RIGHT,
  A4_HEIGHT
} from './pdfBase';

export const generatePrescriptionSlipPdf = (
  doctorHeader: DoctorHeader,
  patient: PatientDetails,
  medications: MedicationItem[],
  advice: AdviceDetails
): jsPDF => {
  const doc = new jsPDF('p', 'mm', 'a4');
  let currentY = drawHeader(doc, doctorHeader, 'PRESCRIPTION SLIP', patient.visitDate);
  currentY = drawPatientBanner(doc, patient, currentY);

  const checkPageBreak = (neededSpace: number) => {
    if (currentY + neededSpace > A4_HEIGHT - 38) {
      doc.addPage();
      currentY = drawHeader(doc, doctorHeader, 'PRESCRIPTION SLIP (CONT.)', patient.visitDate);
      currentY = drawPatientBanner(doc, patient, currentY);
    }
  };

  // Rx Symbol & Legal compliance subtitle
  doc.setFont('times', 'bolditalic');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text('Rx', MARGIN_LEFT + 1, currentY + 4.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text(
    '(Prescribed in generic names as mandated by NMC Regulations & Drugs and Cosmetics Rules)',
    MARGIN_LEFT + 12,
    currentY + 3.8
  );

  currentY += 8;

  // Medication Table
  const tableRows = medications.map((med, index) => {
    const genericNameUpper = (med.genericName || 'MEDICATION').toUpperCase();
    const brandDisplay = med.brandName ? `\n[Brand: ${med.brandName}]` : '';
    const title = `${index + 1}. ${genericNameUpper}${brandDisplay}`;

    const timingEng = med.timing || 'After food';
    const timingHin = TIMING_TRANSLATIONS[timingEng] || '';
    const timingCell = advice.isBilingual && timingHin
      ? `${timingEng}\n(${timingHin})`
      : timingEng;

    return [
      title,
      med.dosageForm || 'Tab',
      med.strength || '-',
      med.frequency || '1-0-1',
      timingCell,
      med.duration || '-',
      med.totalQuantity || '-'
    ];
  });

  if (tableRows.length === 0) {
    tableRows.push(['No medications prescribed for this consultation.', '-', '-', '-', '-', '-', '-']);
  }

  autoTable(doc, {
    startY: currentY,
    head: [['Generic Medicine (CAPITALS)', 'Form', 'Strength', 'Frequency', 'Timing', 'Duration', 'Qty']],
    body: tableRows,
    theme: 'plain',
    headStyles: {
      fillColor: [248, 250, 252], // soft light tint
      textColor: [30, 41, 59], // slate-800
      fontSize: 7.5,
      fontStyle: 'bold',
      lineColor: [226, 232, 240],
      lineWidth: 0.2
    },
    styles: {
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: [15, 23, 42],
      lineColor: [241, 245, 249],
      lineWidth: 0.15
    },
    columnStyles: {
      0: { cellWidth: 58, fontStyle: 'bold' },
      1: { cellWidth: 15 },
      2: { cellWidth: 20 },
      3: { cellWidth: 22 },
      4: { cellWidth: 32 },
      5: { cellWidth: 18 },
      6: { cellWidth: 17, halign: 'center', fontStyle: 'bold' }
    },
    margin: { left: MARGIN_LEFT, right: MARGIN_RIGHT }
  });

  currentY = (doc as any).lastAutoTable.finalY + 7;

  // Advice & Instructions Section
  checkPageBreak(35);
  currentY = drawSectionHeader(doc, 'Advice & Patient Instructions / निर्देश', currentY);

  const selectedAdvicePresets = BILINGUAL_ADVICE_PRESETS.filter(
    (item) => advice.generalAdvice.includes(item.id) || advice.redFlags.includes(item.id)
  );

  if (selectedAdvicePresets.length > 0 || advice.customAdvice || advice.customRedFlags) {
    selectedAdvicePresets.forEach((item) => {
      checkPageBreak(8);
      const isRedFlag = item.category === 'redFlags';
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(isRedFlag ? 220 : 30, isRedFlag ? 38 : 41, isRedFlag ? 38 : 59);
      doc.text(`• ${item.english}`, MARGIN_LEFT + 2, currentY);
      currentY += 3.8;

      if (advice.isBilingual && item.hindi) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(71, 85, 105);
        doc.text(`  (${item.hindi})`, MARGIN_LEFT + 5, currentY);
        currentY += 4;
      }
    });

    if (advice.customAdvice) {
      checkPageBreak(6);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(30, 41, 59);
      const splitCustom = doc.splitTextToSize(`• ${advice.customAdvice}`, 178);
      doc.text(splitCustom, MARGIN_LEFT + 2, currentY);
      currentY += (splitCustom.length * 3.6) + 1;
    }
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text('• Drink plenty of clean water, take adequate physical rest, and consume balanced home meals.', MARGIN_LEFT + 2, currentY);
    currentY += 4.5;
  }

  // Follow-up Consultation
  checkPageBreak(12);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(`Follow-up Consultation / समीक्षा: ${advice.followUp || 'As needed / SOS'}`, MARGIN_LEFT + 2, currentY + 1);

  // Position signature block cleanly near the bottom without floating awkwardly mid-page
  drawDoctorSignatureBox(doc, doctorHeader, A4_HEIGHT - 36);

  // Footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    drawFooter(doc, i, totalPages);
  }

  return doc;
};
