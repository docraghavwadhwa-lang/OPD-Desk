import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DoctorHeader } from '../../types/doctor';
import { PatientDetails } from '../../types/patient';
import { LabOrderItem, LabDepartment } from '../../types/labs';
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

export const generateLabOrdersPdf = (
  doctorHeader: DoctorHeader,
  patient: PatientDetails,
  labOrders: LabOrderItem[],
  provisionalDiagnosis: string = ''
): jsPDF => {
  const doc = new jsPDF('p', 'mm', 'a4');
  let currentY = drawHeader(doc, doctorHeader, 'LAB ORDERS', patient.visitDate);
  currentY = drawPatientBanner(doc, patient, currentY);

  const checkPageBreak = (neededSpace: number) => {
    if (currentY + neededSpace > A4_HEIGHT - 38) {
      doc.addPage();
      currentY = drawHeader(doc, doctorHeader, 'LAB ORDERS (CONT.)', patient.visitDate);
      currentY = drawPatientBanner(doc, patient, currentY);
    }
  };

  // Brief history / Clinical Indication / Diagnosis banner
  if (provisionalDiagnosis && provisionalDiagnosis.trim() !== '') {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text('Clinical Indication / Provisional Diagnosis:', MARGIN_LEFT + 2, currentY + 1);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    const splitDiag = doc.splitTextToSize(provisionalDiagnosis, CONTENT_WIDTH - 65);
    doc.text(splitDiag, MARGIN_LEFT + 65, currentY + 1);
    currentY += Math.max(splitDiag.length * 3.8, 5) + 3;
  } else {
    currentY += 2;
  }

  // Department groupings: Biochemistry, Pathology, Microbiology, and Others
  const standardDepts: LabDepartment[] = ['Biochemistry', 'Pathology', 'Microbiology'];

  standardDepts.forEach((dept) => {
    const deptOrders = labOrders.filter((order) => order.department === dept);
    if (deptOrders.length > 0) {
      checkPageBreak(25);
      currentY = drawSectionHeader(doc, `Department of ${dept}`, currentY);

      const rows = deptOrders.map((order, idx) => [
        `${idx + 1}.`,
        order.testName,
        order.category || dept,
        order.notes || 'Routine'
      ]);

      autoTable(doc, {
        startY: currentY,
        head: [['#', 'Test Requisition Name', 'Category', 'Special Clinical Notes']],
        body: rows,
        theme: 'plain',
        headStyles: {
          fillColor: [248, 250, 252], // soft light tint
          textColor: [30, 41, 59],
          fontSize: 7.5,
          fontStyle: 'bold',
          lineColor: [226, 232, 240],
          lineWidth: 0.2
        },
        styles: {
          fontSize: 7.5,
          cellPadding: 2,
          textColor: [15, 23, 42],
          lineColor: [241, 245, 249],
          lineWidth: 0.15
        },
        columnStyles: {
          0: { cellWidth: 10, halign: 'center' },
          1: { cellWidth: 80, fontStyle: 'bold' },
          2: { cellWidth: 45 },
          3: { cellWidth: 47 }
        },
        margin: { left: MARGIN_LEFT, right: MARGIN_RIGHT }
      });

      currentY = (doc as any).lastAutoTable.finalY + 5;
    }
  });

  // Custom "Others" entries not under the standard 3 departments
  const customOrders = labOrders.filter(
    (order) => !standardDepts.includes(order.department as LabDepartment)
  );
  if (customOrders.length > 0) {
    checkPageBreak(25);
    currentY = drawSectionHeader(doc, 'Other Diagnostic & Imaging Investigations', currentY);

    const rows = customOrders.map((order, idx) => [
      `${idx + 1}.`,
      order.testName,
      order.category || 'Specialized',
      order.notes || 'Routine'
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['#', 'Investigation Name', 'Category', 'Clinical Notes']],
      body: rows,
      theme: 'plain',
      headStyles: {
        fillColor: [248, 250, 252],
        textColor: [30, 41, 59],
        fontSize: 7.5,
        fontStyle: 'bold',
        lineColor: [226, 232, 240],
        lineWidth: 0.2
      },
      styles: {
        fontSize: 7.5,
        cellPadding: 2,
        textColor: [15, 23, 42],
        lineColor: [241, 245, 249],
        lineWidth: 0.15
      },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 80, fontStyle: 'bold' },
        2: { cellWidth: 45 },
        3: { cellWidth: 47 }
      },
      margin: { left: MARGIN_LEFT, right: MARGIN_RIGHT }
    });

    currentY = (doc as any).lastAutoTable.finalY + 5;
  }

  // Fasting / Patient Preparation Instructions
  checkPageBreak(22);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(MARGIN_LEFT, currentY, CONTENT_WIDTH, 14, 0.8, 0.8, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(30, 41, 59);
  doc.text('Important Specimen Collection & Patient Pre-requisites:', MARGIN_LEFT + 3, currentY + 4.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text(
    '• For Fasting Blood Sugar (FBS) & Lipid Profile: 10-12 hours of overnight fasting is mandatory (plain water permitted).',
    MARGIN_LEFT + 3,
    currentY + 8
  );
  doc.text(
    '• For Urine Routine & Culture: Clean-catch midstream morning sample in sterile container provided by the laboratory.',
    MARGIN_LEFT + 3,
    currentY + 11.5
  );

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
