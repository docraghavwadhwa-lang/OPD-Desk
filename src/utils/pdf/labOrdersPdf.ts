import jsPDF from 'jspdf';
import { DoctorHeader } from '../../types/doctor';
import { PatientDetails } from '../../types/patient';
import { LabOrderItem, LabDepartment } from '../../types/labs';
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
  COLOR_STRIP_BORDER,
  drawHeader,
  drawPatientBanner,
  drawSectionHeader,
  drawDoctorSignatureBox,
  drawFooter,
} from './pdfBase';
import { getActiveLabPrerequisites } from '../../data/bilingualAdvice';

export const generateLabOrdersPdf = (
  doctorHeader: DoctorHeader,
  patient: PatientDetails,
  labOrders: LabOrderItem[],
  provisionalDiagnosis?: string,
  isBilingual: boolean = true
): jsPDF => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const checkPageBreak = (neededHeight: number): void => {
    if (currentY + neededHeight > A4_HEIGHT - 38) {
      doc.addPage();
      currentY = drawHeader(doc, doctorHeader, 'LAB ORDERS', patient.visitDate, patient.visitTime);
      currentY = drawPatientBanner(doc, patient, currentY);
    }
  };

  // 1. Header & Patient Strip
  let currentY = drawHeader(doc, doctorHeader, 'LAB ORDERS', patient.visitDate, patient.visitTime);
  currentY = drawPatientBanner(doc, patient, currentY);

  // 2. Clinical Indication / Working Diagnosis if provided
  if (provisionalDiagnosis && provisionalDiagnosis.trim()) {
    checkPageBreak(12);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLOR_SLATE_500);
    doc.text('CLINICAL INDICATION / PROVISIONAL DIAGNOSIS:', MARGIN_LEFT, currentY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLOR_CHARCOAL);
    const splitDiag = doc.splitTextToSize(provisionalDiagnosis.trim(), CONTENT_WIDTH - 75);
    doc.text(splitDiag, MARGIN_LEFT + 70, currentY);
    currentY += Math.max(splitDiag.length * 4, 5);
  }

  // 3. Grouped Laboratory Orders (Without Serial Numbers)
  const depts: LabDepartment[] = ['Biochemistry', 'Pathology', 'Microbiology'];
  const customOrders = labOrders.filter((o) => !depts.includes(o.department as LabDepartment));

  depts.forEach((dept) => {
    const tests = labOrders.filter((o) => o.department === dept);
    if (tests.length === 0) return;

    checkPageBreak(20);
    currentY = drawSectionHeader(doc, `${dept} Requisitions (${tests.length})`, currentY);

    // Render clean grid of tests (2 columns, without serial numbers)
    const colWidth = (CONTENT_WIDTH - 4) / 2;
    for (let i = 0; i < tests.length; i += 2) {
      checkPageBreak(5.5);
      const test1 = tests[i];
      const test2 = tests[i + 1];

      // Col 1
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...COLOR_CHARCOAL);
      doc.text(`• ${test1.testName}`, MARGIN_LEFT + 2, currentY);

      // Col 2
      if (test2) {
        doc.text(`• ${test2.testName}`, MARGIN_LEFT + colWidth + 4, currentY);
      }

      currentY += 4.5;
    }

    currentY += 2;
  });

  // Custom / Other orders if present
  if (customOrders.length > 0) {
    checkPageBreak(20);
    currentY = drawSectionHeader(doc, `Additional Investigations (${customOrders.length})`, currentY);

    const colWidth = (CONTENT_WIDTH - 4) / 2;
    for (let i = 0; i < customOrders.length; i += 2) {
      checkPageBreak(5.5);
      const test1 = customOrders[i];
      const test2 = customOrders[i + 1];

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...COLOR_CHARCOAL);
      doc.text(`• ${test1.testName}`, MARGIN_LEFT + 2, currentY);

      if (test2) {
        doc.text(`• ${test2.testName}`, MARGIN_LEFT + colWidth + 4, currentY);
      }

      currentY += 4.5;
    }

    currentY += 2;
  }

  // 4. Dynamic Test-Specific Patient Pre-Requisites (Requirement 5)
  // ONLY render when active preparation instructions match ordered tests!
  const activePrereqs = getActiveLabPrerequisites(labOrders);

  if (activePrereqs.length > 0) {
    checkPageBreak(25);

    const prereqBoxY = currentY + 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLOR_PRIMARY);
    doc.text('SPECIAL PATIENT PREPARATION & SAMPLE COLLECTION INSTRUCTIONS:', MARGIN_LEFT, prereqBoxY);

    let pY = prereqBoxY + 4.5;
    activePrereqs.forEach((item) => {
      checkPageBreak(9);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...COLOR_CHARCOAL);
      doc.text(`• ${item.english}`, MARGIN_LEFT + 3, pY);
      pY += 3.5;

      if (isBilingual && item.hindi) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7);
        doc.setTextColor(...COLOR_PRIMARY);
        doc.text(item.hindi, MARGIN_LEFT + 6, pY);
        pY += 3.5;
      }
    });

    currentY = pY + 2;
  }

  // 5. Clean Physical Signature Line (Anchored near bottom right)
  drawDoctorSignatureBox(doc, doctorHeader, currentY + 6);
  drawFooter(doc, doctorHeader);

  return doc;
};
