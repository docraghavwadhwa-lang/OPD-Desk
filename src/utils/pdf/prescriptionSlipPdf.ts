import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DoctorHeader } from '../../types/doctor';
import { PatientDetails } from '../../types/patient';
import { MedicationItem } from '../../types/prescription';
import { AdviceDetails } from '../../types';
import { TIMING_TRANSLATIONS, BILINGUAL_ADVICE_PRESETS } from '../../data/bilingualAdvice';
import { drawHeader, drawPatientBanner, drawDoctorSignatureBox, drawFooter, MARGIN_LEFT, A4_WIDTH, MARGIN_RIGHT, CONTENT_WIDTH, A4_HEIGHT } from './pdfBase';

export const generatePrescriptionSlipPdf = (
  doctorHeader: DoctorHeader,
  patient: PatientDetails,
  medications: MedicationItem[],
  advice: AdviceDetails
): jsPDF => {
  const doc = new jsPDF('p', 'mm', 'a4');
  let currentY = drawHeader(doc, doctorHeader, 'OPD PRESCRIPTION SLIP (R_x)');
  currentY = drawPatientBanner(doc, patient, currentY);

  // Rx Symbol
  doc.setFont('times', 'bolditalic');
  doc.setFontSize(22);
  doc.setTextColor(2, 132, 199);
  doc.text('Rx', MARGIN_LEFT, currentY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('(Prescribed in accordance with NMC Regulations & Drugs and Cosmetics Rules)', MARGIN_LEFT + 15, currentY + 5);

  currentY += 10;

  // Medications Table
  const tableRows = medications.map((med, index) => {
    const genericNameUpper = (med.genericName || 'MEDICATION').toUpperCase();
    const brandDisplay = med.brandName ? ` [Brand: ${med.brandName}]` : '';
    const medicineTitle = `${index + 1}. ${genericNameUpper}${brandDisplay}`;
    
    // Timing and translation
    const timingEng = med.timing || 'After food';
    const timingHin = TIMING_TRANSLATIONS[timingEng] || '';
    const timingCell = advice.isBilingual && timingHin
      ? `${timingEng}\n(${timingHin})`
      : timingEng;

    return [
      medicineTitle,
      med.dosageForm || 'Tab',
      med.strength || '-',
      med.frequency || '1-0-1',
      timingCell,
      med.duration || '-',
      med.totalQuantity || '-'
    ];
  });

  if (tableRows.length === 0) {
    tableRows.push(['No medications prescribed for this visit.', '-', '-', '-', '-', '-', '-']);
  }

  autoTable(doc, {
    startY: currentY,
    head: [['Generic Medicine (CAPITALS)', 'Form', 'Strength', 'Frequency', 'Timing', 'Duration', 'Qty']],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [2, 132, 199],
      textColor: [255, 255, 255],
      fontSize: 8.5,
      fontStyle: 'bold',
      halign: 'left'
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.3
    },
    columnStyles: {
      0: { cellWidth: 60, fontStyle: 'bold' },
      1: { cellWidth: 15 },
      2: { cellWidth: 20 },
      3: { cellWidth: 22 },
      4: { cellWidth: 32 },
      5: { cellWidth: 18 },
      6: { cellWidth: 15, halign: 'center', fontStyle: 'bold' }
    },
    margin: { left: MARGIN_LEFT, right: MARGIN_RIGHT }
  });

  const finalY = (doc as any).lastAutoTable.finalY + 8;
  currentY = finalY;

  // Advice & Instructions Section
  if (currentY < A4_HEIGHT - 65) {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(MARGIN_LEFT, currentY, CONTENT_WIDTH, 6, 1, 1, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(2, 132, 199);
    doc.text('ADVICE & GENERAL INSTRUCTIONS / निर्देश', MARGIN_LEFT + 3, currentY + 4.2);

    currentY += 10;
    doc.setFontSize(8);

    // List advice items
    const selectedAdvicePresets = BILINGUAL_ADVICE_PRESETS.filter(item => 
      advice.generalAdvice.includes(item.id) || advice.redFlags.includes(item.id)
    );

    if (selectedAdvicePresets.length > 0 || advice.customAdvice || advice.customRedFlags) {
      selectedAdvicePresets.slice(0, 4).forEach((item) => {
        if (currentY < A4_HEIGHT - 45) {
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(30, 41, 59);
          doc.text(`• ${item.english}`, MARGIN_LEFT + 3, currentY);
          currentY += 4.2;

          if (advice.isBilingual && item.hindi) {
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(71, 85, 105);
            doc.text(`  (${item.hindi})`, MARGIN_LEFT + 5, currentY);
            currentY += 4.5;
          }
        }
      });

      if (advice.customAdvice && currentY < A4_HEIGHT - 45) {
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(`• ${advice.customAdvice}`, MARGIN_LEFT + 3, currentY);
        currentY += 5;
      }
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text('• Drink adequate water and take balanced meals.', MARGIN_LEFT + 3, currentY);
      currentY += 5;
    }

    // Follow-up note
    if (advice.followUp && currentY < A4_HEIGHT - 40) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(2, 132, 199);
      doc.text(`Follow-up / समीक्षा: ${advice.followUp}`, MARGIN_LEFT + 3, currentY);
    }
  }

  // Doctor Signature Box
  drawDoctorSignatureBox(doc, doctorHeader, A4_HEIGHT - 36);

  // Footer
  drawFooter(doc, 1, 1);

  return doc;
};
