import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DoctorHeader } from '../../types/doctor';
import { PatientDetails } from '../../types/patient';
import { ClinicalWorkflowState } from '../../types/clinical';
import { MedicationItem } from '../../types/prescription';
import { LabOrderItem } from '../../types/labs';
import { AdviceDetails } from '../../types';
import { drawHeader, drawPatientBanner, drawDoctorSignatureBox, drawFooter, MARGIN_LEFT, A4_WIDTH, MARGIN_RIGHT, CONTENT_WIDTH, A4_HEIGHT } from './pdfBase';

export const generateCaseSheetPdf = (
  doctorHeader: DoctorHeader,
  patient: PatientDetails,
  clinical: ClinicalWorkflowState,
  medications: MedicationItem[],
  labOrders: LabOrderItem[],
  advice: AdviceDetails
): jsPDF => {
  const doc = new jsPDF('p', 'mm', 'a4');
  let currentY = drawHeader(doc, doctorHeader, 'OPD CLINICAL CASE SHEET & MEDICAL RECORD');
  currentY = drawPatientBanner(doc, patient, currentY);

  // Helper for section header
  const drawSectionBadge = (title: string, y: number): number => {
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(MARGIN_LEFT, y, CONTENT_WIDTH, 5.5, 0.8, 0.8, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(2, 132, 199);
    doc.text(title.toUpperCase(), MARGIN_LEFT + 2.5, y + 3.8);
    return y + 7.5;
  };

  // Check page overflow helper
  const checkPageBreak = (neededSpace: number) => {
    if (currentY + neededSpace > A4_HEIGHT - 35) {
      doc.addPage();
      currentY = drawHeader(doc, doctorHeader, 'OPD CASE SHEET (CONTINUED)');
      currentY = drawPatientBanner(doc, patient, currentY);
    }
  };

  // 1. CHIEF COMPLAINTS & MICRO-HOPI
  checkPageBreak(25);
  currentY = drawSectionBadge('1. Chief Complaints & History of Present Illness (Micro-HOPI)', currentY);

  if (clinical.chiefComplaints.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('No specific chief complaints recorded.', MARGIN_LEFT + 3, currentY);
    currentY += 5;
  } else {
    clinical.chiefComplaints.forEach((cc) => {
      checkPageBreak(12);
      const hopi = clinical.microHopi[cc.name];
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(`• ${cc.name}:`, MARGIN_LEFT + 3, currentY);

      let hopiDesc = '';
      if (hopi) {
        const parts = [
          hopi.duration ? `Duration: ${hopi.duration}` : '',
          hopi.onsetCourse ? `Onset: ${hopi.onsetCourse}` : '',
          hopi.aggravating ? `Aggravated by: ${hopi.aggravating}` : '',
          hopi.relieving ? `Relieved by: ${hopi.relieving}` : '',
          hopi.others ? `Note: ${hopi.others}` : ''
        ].filter(Boolean);
        hopiDesc = parts.join(' | ');
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(51, 65, 85);
      const splitText = doc.splitTextToSize(hopiDesc || 'No HOPI qualifiers specified', CONTENT_WIDTH - 25);
      doc.text(splitText, MARGIN_LEFT + 25, currentY);
      currentY += Math.max(splitText.length * 4, 4.5);
    });
  }

  // 2. PERTINENT POSITIVE & NEGATIVE HISTORY
  currentY += 2;
  checkPageBreak(20);
  currentY = drawSectionBadge('2. Pertinent Positive & Negative History', currentY);

  const pertinentEntries = Object.entries(clinical.pertinentHistory);
  const positive = pertinentEntries.filter(([_, status]) => status === 'yes').map(([label]) => label);
  const negative = pertinentEntries.filter(([_, status]) => status === 'no').map(([label]) => label);

  doc.setFontSize(7.5);
  // Pertinent Positives (+)
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(185, 28, 28);
  doc.text('Pertinent (+): ', MARGIN_LEFT + 3, currentY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  const posText = positive.length > 0 ? positive.join(', ') : 'None reported';
  const splitPos = doc.splitTextToSize(posText, CONTENT_WIDTH - 25);
  doc.text(splitPos, MARGIN_LEFT + 25, currentY);
  currentY += splitPos.length * 3.8 + 1;

  // Pertinent Negatives (-)
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(2, 132, 199);
  doc.text('Pertinent (-): ', MARGIN_LEFT + 3, currentY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  const negText = negative.length > 0 ? negative.join(', ') : 'None specified';
  const splitNeg = doc.splitTextToSize(negText, CONTENT_WIDTH - 25);
  doc.text(splitNeg, MARGIN_LEFT + 25, currentY);
  currentY += splitNeg.length * 3.8 + 2;

  // 3. PAST & FAMILY HISTORY
  checkPageBreak(18);
  currentY = drawSectionBadge('3. Past Medical & Family History', currentY);
  doc.setFontSize(7.5);

  const pastCombined = [
    ...(clinical.pastHistory.selected || []),
    clinical.pastHistory.others
  ].filter(Boolean).join(', ') || 'No significant past chronic illnesses reported';

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Past History: ', MARGIN_LEFT + 3, currentY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  const splitPast = doc.splitTextToSize(pastCombined, CONTENT_WIDTH - 25);
  doc.text(splitPast, MARGIN_LEFT + 25, currentY);
  currentY += splitPast.length * 3.8 + 1;

  const familyCombined = [
    ...(clinical.familyHistory.selected || []),
    clinical.familyHistory.note,
    clinical.familyHistory.others
  ].filter(Boolean).join(' | ') || 'Non-contributory';

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Family History: ', MARGIN_LEFT + 3, currentY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  const splitFam = doc.splitTextToSize(familyCombined, CONTENT_WIDTH - 25);
  doc.text(splitFam, MARGIN_LEFT + 25, currentY);
  currentY += splitFam.length * 3.8 + 2;

  // 4. VITALS & PHYSICAL EXAMINATION
  checkPageBreak(22);
  currentY = drawSectionBadge('4. Vitals & Clinical Examination', currentY);
  doc.setFontSize(7.5);

  const v = clinical.vitalsAndExam;
  const vitalsRow = [
    `BP: ${v.bp || '-'} mmHg`,
    `Pulse: ${v.pulse || '-'} bpm`,
    `Temp: ${v.temp || '-'} °F`,
    `SpO2: ${v.spo2 || '-'} %`,
    `RR: ${v.rr || '-'} /min`,
    `BMI: ${v.bmi || '-'}`
  ].join('   |   ');

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(vitalsRow, MARGIN_LEFT + 3, currentY);
  currentY += 4.5;

  const systemic = [
    v.cvs ? `CVS: ${v.cvs}` : '',
    v.rs ? `RS: ${v.rs}` : '',
    v.pa ? `P/A: ${v.pa}` : '',
    v.cns ? `CNS: ${v.cns}` : '',
    v.generalExamNotes ? `General: ${v.generalExamNotes}` : '',
    v.examOthers ? `Others: ${v.examOthers}` : ''
  ].filter(Boolean).join('  ;  ') || 'Systemic examination essentially normal.';

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  const splitSys = doc.splitTextToSize(systemic, CONTENT_WIDTH - 6);
  doc.text(splitSys, MARGIN_LEFT + 3, currentY);
  currentY += splitSys.length * 3.8 + 2;

  // 5. WORKING DIAGNOSIS
  checkPageBreak(15);
  currentY = drawSectionBadge('5. Working / Provisional Diagnosis', currentY);
  const diagnoses = [
    ...(clinical.workingDiagnosis.selected || []),
    clinical.workingDiagnosis.others
  ].filter(Boolean).join('; ') || 'Clinical investigation under evaluation';

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  const splitDiag = doc.splitTextToSize(diagnoses, CONTENT_WIDTH - 6);
  doc.text(splitDiag, MARGIN_LEFT + 3, currentY);
  currentY += splitDiag.length * 4 + 3;

  // 6. MEDICATIONS SUMMARY TABLE
  checkPageBreak(30);
  currentY = drawSectionBadge('6. Prescribed Medications (Summary)', currentY);

  const medRows = medications.map((med, idx) => [
    `${idx + 1}. ${(med.genericName || 'MED').toUpperCase()}`,
    med.dosageForm || 'Tab',
    med.strength || '-',
    med.frequency || '1-0-1',
    med.timing || 'After food',
    med.duration || '-',
    med.totalQuantity || '-'
  ]);

  if (medRows.length === 0) {
    medRows.push(['No medications prescribed', '-', '-', '-', '-', '-', '-']);
  }

  autoTable(doc, {
    startY: currentY,
    head: [['Generic Medicine', 'Form', 'Strength', 'Dose/Freq', 'Timing', 'Duration', 'Qty']],
    body: medRows,
    theme: 'plain',
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [2, 132, 199],
      fontSize: 7.5,
      fontStyle: 'bold'
    },
    styles: {
      fontSize: 7.5,
      cellPadding: 1.8,
      lineColor: [226, 232, 240],
      lineWidth: 0.2
    },
    columnStyles: {
      0: { cellWidth: 55, fontStyle: 'bold' }
    },
    margin: { left: MARGIN_LEFT, right: MARGIN_RIGHT }
  });

  currentY = (doc as any).lastAutoTable.finalY + 4;

  // 7. LAB INVESTIGATIONS ORDERED
  if (labOrders.length > 0) {
    checkPageBreak(25);
    currentY = drawSectionBadge('7. Laboratory Investigations Advised', currentY);
    const labSummary = labOrders.map(l => `${l.testName} (${l.department})`).join(', ');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    const splitLabs = doc.splitTextToSize(labSummary, CONTENT_WIDTH - 6);
    doc.text(splitLabs, MARGIN_LEFT + 3, currentY);
    currentY += splitLabs.length * 3.8 + 3;
  }

  // 8. FOLLOW UP & SIGNATURE
  checkPageBreak(30);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(2, 132, 199);
  doc.text(`Follow-up Advice: ${advice.followUp || 'As needed (SOS)'}`, MARGIN_LEFT + 3, currentY);

  drawDoctorSignatureBox(doc, doctorHeader, A4_HEIGHT - 35);
  drawFooter(doc, 1, 1);

  return doc;
};
