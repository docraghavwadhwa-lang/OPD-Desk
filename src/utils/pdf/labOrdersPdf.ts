import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DoctorHeader } from '../../types/doctor';
import { PatientDetails } from '../../types/patient';
import { LabOrderItem, LabDepartment } from '../../types/labs';
import { drawHeader, drawPatientBanner, drawDoctorSignatureBox, drawFooter, MARGIN_LEFT, MARGIN_RIGHT, CONTENT_WIDTH, A4_HEIGHT } from './pdfBase';

export const generateLabOrdersPdf = (
  doctorHeader: DoctorHeader,
  patient: PatientDetails,
  labOrders: LabOrderItem[],
  provisionalDiagnosis: string = ''
): jsPDF => {
  const doc = new jsPDF('p', 'mm', 'a4');
  let currentY = drawHeader(doc, doctorHeader, 'LABORATORY INVESTIGATION REQUISITION');
  currentY = drawPatientBanner(doc, patient, currentY);

  // Provisional Diagnosis / Clinical Indication banner
  if (provisionalDiagnosis) {
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(MARGIN_LEFT, currentY, CONTENT_WIDTH, 7, 1, 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(2, 132, 199);
    doc.text('Clinical Indication / Provisional Diagnosis: ', MARGIN_LEFT + 3, currentY + 4.8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(provisionalDiagnosis, MARGIN_LEFT + 65, currentY + 4.8);
    currentY += 11;
  } else {
    currentY += 4;
  }

  // Department groupings
  const departments: LabDepartment[] = ['Biochemistry', 'Pathology', 'Microbiology'];

  departments.forEach((dept) => {
    const deptOrders = labOrders.filter(order => order.department === dept);
    if (deptOrders.length > 0) {
      // Department header
      doc.setFillColor(2, 132, 199);
      doc.rect(MARGIN_LEFT, currentY, CONTENT_WIDTH, 6, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(255, 255, 255);
      doc.text(`DEPARTMENT OF ${dept.toUpperCase()}`, MARGIN_LEFT + 4, currentY + 4.3);
      currentY += 7;

      const rows = deptOrders.map((order, idx) => [
        `${idx + 1}.`,
        order.testName,
        order.category || dept,
        order.notes || 'Routine'
      ]);

      autoTable(doc, {
        startY: currentY,
        head: [['#', 'Test Requisition Name', 'Category', 'Special Clinical Instructions']],
        body: rows,
        theme: 'grid',
        headStyles: {
          fillColor: [248, 250, 252],
          textColor: [71, 85, 105],
          fontSize: 8,
          fontStyle: 'bold'
        },
        styles: {
          fontSize: 8,
          cellPadding: 2,
          textColor: [15, 23, 42],
          lineColor: [226, 232, 240],
          lineWidth: 0.2
        },
        columnStyles: {
          0: { cellWidth: 10, halign: 'center' },
          1: { cellWidth: 80, fontStyle: 'bold' },
          2: { cellWidth: 45 },
          3: { cellWidth: 45 }
        },
        margin: { left: MARGIN_LEFT, right: MARGIN_RIGHT }
      });

      currentY = (doc as any).lastAutoTable.finalY + 6;
    }
  });

  // Fasting / Patient preparation guidelines note
  if (currentY < A4_HEIGHT - 60) {
    doc.setFillColor(254, 243, 199); // Amber-100
    doc.setDrawColor(245, 158, 11);
    doc.roundedRect(MARGIN_LEFT, currentY, CONTENT_WIDTH, 14, 1, 1, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(180, 83, 9);
    doc.text('Important Patient Pre-requisites & Instructions:', MARGIN_LEFT + 3, currentY + 4.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(146, 64, 14);
    doc.text('• For Fasting Blood Sugar (FBS) & Lipid Profile: 10 to 12 hours of overnight fasting is mandatory (water permitted).', MARGIN_LEFT + 3, currentY + 8.5);
    doc.text('• For Urine Routine / Culture: Collect clean-catch midstream morning sample in sterile container provided by lab.', MARGIN_LEFT + 3, currentY + 12);
  }

  // Doctor Signature Box
  drawDoctorSignatureBox(doc, doctorHeader, A4_HEIGHT - 36);

  // Footer
  drawFooter(doc, 1, 1);

  return doc;
};
