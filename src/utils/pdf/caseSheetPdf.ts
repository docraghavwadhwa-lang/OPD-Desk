import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DoctorHeader } from '../../types/doctor';
import { PatientDetails } from '../../types/patient';
import { ClinicalWorkflowState } from '../../types/clinical';
import { MedicationItem } from '../../types/prescription';
import { LabOrderItem } from '../../types/labs';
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
  CONTENT_WIDTH,
  A4_HEIGHT
} from './pdfBase';

export const generateCaseSheetPdf = (
  doctorHeader: DoctorHeader,
  patient: PatientDetails,
  clinical: ClinicalWorkflowState,
  medications: MedicationItem[],
  labOrders: LabOrderItem[],
  advice: AdviceDetails
): jsPDF => {
  const doc = new jsPDF('p', 'mm', 'a4');
  let currentY = drawHeader(doc, doctorHeader, 'OPD CASE SHEET', patient.visitDate);
  currentY = drawPatientBanner(doc, patient, currentY);

  const checkPageBreak = (neededSpace: number) => {
    if (currentY + neededSpace > A4_HEIGHT - 38) {
      doc.addPage();
      currentY = drawHeader(doc, doctorHeader, 'OPD CASE SHEET (CONT.)', patient.visitDate);
      currentY = drawPatientBanner(doc, patient, currentY);
    }
  };

  // --- 1. CHIEF COMPLAINTS & MICRO-HOPI ---
  checkPageBreak(25);
  currentY = drawSectionHeader(doc, '1. Chief Complaints & History of Present Illness (Micro-HOPI)', currentY);

  if (clinical.chiefComplaints.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text('No specific chief complaints recorded for this consultation.', MARGIN_LEFT + 2, currentY);
    currentY += 5;
  } else {
    clinical.chiefComplaints.forEach((cc) => {
      checkPageBreak(14);
      const hopi = clinical.microHopi[cc.name];

      // Complaint name
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42); // slate-900
      doc.text(`• ${cc.name.toUpperCase()}`, MARGIN_LEFT + 2, currentY);

      // Micro-HOPI details
      if (hopi) {
        const lineParts: string[] = [];
        if (hopi.duration) lineParts.push(`Duration: ${hopi.duration}`);
        if (hopi.onsetCourse) lineParts.push(`Onset/Course: ${hopi.onsetCourse}`);
        if (hopi.aggravating) lineParts.push(`Aggravating: ${hopi.aggravating}`);
        if (hopi.relieving) lineParts.push(`Relieving: ${hopi.relieving}`);

        const rowText = lineParts.length > 0 ? lineParts.join('   |   ') : 'No aggravating/relieving factors specified';
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(51, 65, 85);
        const splitRow = doc.splitTextToSize(rowText, CONTENT_WIDTH - 10);
        doc.text(splitRow, MARGIN_LEFT + 6, currentY + 3.8);
        currentY += 4 + (splitRow.length * 3.4);

        if (hopi.others && hopi.others.trim() !== '') {
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(7);
          doc.setTextColor(100, 116, 139);
          const splitNote = doc.splitTextToSize(`Clinical Note: ${hopi.others}`, CONTENT_WIDTH - 10);
          doc.text(splitNote, MARGIN_LEFT + 6, currentY);
          currentY += splitNote.length * 3.2 + 1;
        }
      } else {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text('Present without further qualifying features.', MARGIN_LEFT + 6, currentY + 3.8);
        currentY += 7;
      }
    });
    currentY += 1.5;
  }

  // --- 2. PERTINENT POSITIVE & NEGATIVE HISTORY ---
  checkPageBreak(18);
  currentY = drawSectionHeader(doc, '2. Pertinent Positive & Negative History', currentY);

  const pertinentEntries = Object.entries(clinical.pertinentHistory);
  const positives = pertinentEntries.filter(([_, status]) => status === 'yes').map(([label]) => label);
  const negatives = pertinentEntries.filter(([_, status]) => status === 'no').map(([label]) => label);

  doc.setFontSize(7.5);

  // Pertinent Positives (+)
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(220, 38, 38); // red-600
  doc.text('(+) Pertinent Positives:', MARGIN_LEFT + 2, currentY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  const posString = positives.length > 0 ? positives.join(', ') : 'None reported';
  const splitPos = doc.splitTextToSize(posString, CONTENT_WIDTH - 38);
  doc.text(splitPos, MARGIN_LEFT + 38, currentY);
  currentY += Math.max(splitPos.length * 3.4, 4) + 1.5;

  // Pertinent Negatives (-)
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(2, 132, 199); // sky-600
  doc.text('(-) Pertinent Negatives:', MARGIN_LEFT + 2, currentY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  const negString = negatives.length > 0 ? negatives.join(', ') : 'None specified';
  const splitNeg = doc.splitTextToSize(negString, CONTENT_WIDTH - 38);
  doc.text(splitNeg, MARGIN_LEFT + 38, currentY);
  currentY += Math.max(splitNeg.length * 3.4, 4) + 2.5;

  // --- 3. PAST MEDICAL & FAMILY HISTORY ---
  checkPageBreak(16);
  currentY = drawSectionHeader(doc, '3. Past Medical & Family History', currentY);
  doc.setFontSize(7.5);

  // Past History
  const pastItems = [
    ...(clinical.pastHistory.selected || []),
    clinical.pastHistory.others
  ].filter(Boolean);
  const pastText = pastItems.length > 0 ? pastItems.join(', ') : 'No prior chronic illnesses or surgical interventions reported';

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Past Medical History:', MARGIN_LEFT + 2, currentY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  const splitPast = doc.splitTextToSize(pastText, CONTENT_WIDTH - 36);
  doc.text(splitPast, MARGIN_LEFT + 36, currentY);
  currentY += Math.max(splitPast.length * 3.4, 4) + 1.5;

  // Family History
  const familyItems = [
    ...(clinical.familyHistory.selected || []),
    clinical.familyHistory.note,
    clinical.familyHistory.others
  ].filter(Boolean);
  const familyText = familyItems.length > 0 ? familyItems.join(' | ') : 'Non-contributory / No significant hereditary illness';

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Family History:', MARGIN_LEFT + 2, currentY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  const splitFam = doc.splitTextToSize(familyText, CONTENT_WIDTH - 36);
  doc.text(splitFam, MARGIN_LEFT + 36, currentY);
  currentY += Math.max(splitFam.length * 3.4, 4) + 2.5;

  // --- 4. VITALS & PHYSICAL EXAMINATION ---
  checkPageBreak(22);
  currentY = drawSectionHeader(doc, '4. Vitals & Clinical Examination', currentY);

  const v = clinical.vitalsAndExam;
  const vitalsPillHeight = 6.5;

  // Soft light-tinted strip for vitals
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(MARGIN_LEFT, currentY, CONTENT_WIDTH, vitalsPillHeight, 0.8, 0.8, 'FD');

  const vitalsText = [
    `BP: ${v.bp || '-'} mmHg`,
    `Pulse: ${v.pulse || '-'} bpm`,
    `Temp: ${v.temp || '-'} °F`,
    `SpO2: ${v.spo2 || '-'} %`,
    `RR: ${v.rr || '-'} /min`,
    `BMI: ${v.bmi || '-'}`
  ].join('     |     ');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text(vitalsText, MARGIN_LEFT + CONTENT_WIDTH / 2, currentY + 4.3, { align: 'center' });
  currentY += vitalsPillHeight + 2.5;

  // Systemic & General Exam
  const systemicParts = [
    v.cvs ? `CVS: ${v.cvs}` : '',
    v.rs ? `RS: ${v.rs}` : '',
    v.pa ? `P/A: ${v.pa}` : '',
    v.cns ? `CNS: ${v.cns}` : '',
    v.generalExamNotes ? `General Notes: ${v.generalExamNotes}` : '',
    v.examOthers ? `Other Findings: ${v.examOthers}` : ''
  ].filter(Boolean);

  const systemicText = systemicParts.length > 0 ? systemicParts.join('  ;  ') : 'Systemic examination essentially within normal limits.';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  const splitSys = doc.splitTextToSize(systemicText, CONTENT_WIDTH - 4);
  doc.text(splitSys, MARGIN_LEFT + 2, currentY);
  currentY += (splitSys.length * 3.4) + 2.5;

  // --- 5. WORKING / PROVISIONAL DIAGNOSIS ---
  checkPageBreak(15);
  currentY = drawSectionHeader(doc, '5. Working / Provisional Diagnosis', currentY);

  const diagItems = [
    ...(clinical.workingDiagnosis.selected || []),
    clinical.workingDiagnosis.others
  ].filter(Boolean);
  const diagText = diagItems.length > 0 ? diagItems.join('; ') : 'Under evaluation / Symptomatic assessment';

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  const splitDiag = doc.splitTextToSize(diagText, CONTENT_WIDTH - 4);
  doc.text(splitDiag, MARGIN_LEFT + 2, currentY);
  currentY += (splitDiag.length * 3.8) + 2.5;

  // --- 6. PRESCRIBED MEDICATIONS TABLE ---
  checkPageBreak(28);
  currentY = drawSectionHeader(doc, '6. Prescribed Medications (Indian NMC Medico-Legal Format)', currentY);

  const medRows = medications.map((med, idx) => {
    const genericNameCaps = (med.genericName || 'MEDICATION').toUpperCase();
    const brandStr = med.brandName ? `\n[Brand: ${med.brandName}]` : '';
    const title = `${idx + 1}. ${genericNameCaps}${brandStr}`;

    const timingEng = med.timing || 'After food';
    const timingHin = TIMING_TRANSLATIONS[timingEng] || '';
    const timingDisplay = advice.isBilingual && timingHin
      ? `${timingEng}\n(${timingHin})`
      : timingEng;

    return [
      title,
      med.dosageForm || 'Tab',
      med.strength || '-',
      med.frequency || '1-0-1',
      timingDisplay,
      med.duration || '-',
      med.totalQuantity || '-'
    ];
  });

  if (medRows.length === 0) {
    medRows.push(['No medications prescribed for this consultation.', '-', '-', '-', '-', '-', '-']);
  }

  autoTable(doc, {
    startY: currentY,
    head: [['Generic Medicine (CAPITALS)', 'Form', 'Strength', 'Frequency', 'Timing', 'Duration', 'Qty']],
    body: medRows,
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
      fontSize: 7.2,
      cellPadding: 2,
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

  currentY = (doc as any).lastAutoTable.finalY + 4;

  // --- 7. LAB ORDERS (IF ORDERED) ---
  if (labOrders.length > 0) {
    checkPageBreak(24);
    currentY = drawSectionHeader(doc, '7. Laboratory Investigations Advised', currentY);

    const depts = ['Biochemistry', 'Pathology', 'Microbiology'] as const;
    depts.forEach((dept) => {
      const orders = labOrders.filter((o) => o.department === dept);
      if (orders.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(30, 41, 59);
        doc.text(`${dept}: `, MARGIN_LEFT + 2, currentY);

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(51, 65, 85);
        const testNames = orders.map((o) => o.testName).join(', ');
        const splitTests = doc.splitTextToSize(testNames, CONTENT_WIDTH - 28);
        doc.text(splitTests, MARGIN_LEFT + 28, currentY);
        currentY += Math.max(splitTests.length * 3.4, 4) + 1;
      }
    });

    // Custom or uncategorized lab tests
    const customOrders = labOrders.filter((o) => !depts.includes(o.department as any));
    if (customOrders.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(30, 41, 59);
      doc.text('Other Tests: ', MARGIN_LEFT + 2, currentY);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(51, 65, 85);
      const testNames = customOrders.map((o) => o.testName).join(', ');
      const splitTests = doc.splitTextToSize(testNames, CONTENT_WIDTH - 28);
      doc.text(splitTests, MARGIN_LEFT + 28, currentY);
      currentY += Math.max(splitTests.length * 3.4, 4) + 1;
    }
    currentY += 2;
  }

  // --- 8. ADVICE & FOLLOW-UP ---
  checkPageBreak(25);
  currentY = drawSectionHeader(doc, '8. Advice & Follow-Up Instructions', currentY);

  const selectedPresets = BILINGUAL_ADVICE_PRESETS.filter(
    (item) => advice.generalAdvice.includes(item.id) || advice.redFlags.includes(item.id)
  );

  if (selectedPresets.length > 0 || advice.customAdvice || advice.customRedFlags) {
    selectedPresets.forEach((item) => {
      checkPageBreak(8);
      const isRedFlag = item.category === 'redFlags';
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(isRedFlag ? 220 : 30, isRedFlag ? 38 : 41, isRedFlag ? 38 : 59);
      doc.text(`• ${item.english}`, MARGIN_LEFT + 2, currentY);
      currentY += 3.6;

      if (advice.isBilingual && item.hindi) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(71, 85, 105);
        doc.text(`  (${item.hindi})`, MARGIN_LEFT + 4, currentY);
        currentY += 3.8;
      }
    });

    if (advice.customAdvice) {
      checkPageBreak(6);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(30, 41, 59);
      const splitCustom = doc.splitTextToSize(`• ${advice.customAdvice}`, CONTENT_WIDTH - 6);
      doc.text(splitCustom, MARGIN_LEFT + 2, currentY);
      currentY += (splitCustom.length * 3.4) + 1;
    }
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    doc.text('• Adequate oral hydration and balanced nutritious diet.', MARGIN_LEFT + 2, currentY);
    currentY += 4.5;
  }

  // Follow-up
  checkPageBreak(10);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  const fuText = `Follow-up Consultation: ${advice.followUp || 'As needed / SOS'}`;
  doc.text(fuText, MARGIN_LEFT + 2, currentY);

  // Doctor Signature Box
  drawDoctorSignatureBox(doc, doctorHeader, A4_HEIGHT - 36);

  // Footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    drawFooter(doc, i, totalPages);
  }

  return doc;
};
