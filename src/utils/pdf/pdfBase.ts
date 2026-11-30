import jsPDF from 'jspdf';
import { DoctorHeader } from '../../types/doctor';
import { PatientDetails } from '../../types/patient';

export const A4_WIDTH = 210;
export const A4_HEIGHT = 297;
export const MARGIN_LEFT = 14;
export const MARGIN_RIGHT = 14;
export const CONTENT_WIDTH = A4_WIDTH - MARGIN_LEFT - MARGIN_RIGHT;

export const drawHeader = (doc: jsPDF, header: DoctorHeader, documentTitle: string): number => {
  // Top brand bar
  doc.setFillColor(2, 132, 199); // Sky/Navy blue
  doc.rect(0, 0, A4_WIDTH, 5, 'F');

  // Clinic Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text(header.clinicName || 'OPD CLINIC', MARGIN_LEFT, 14);

  // Clinic Address & Contact
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105); // slate-600
  const clinicMeta = [header.clinicAddress, `Phone: ${header.contactNumber} | OPD Hours: ${header.opdTimings}`].filter(Boolean).join(' | ');
  const splitClinicMeta = doc.splitTextToSize(clinicMeta, 120);
  doc.text(splitClinicMeta, MARGIN_LEFT, 19);

  // Doctor Details (Right-aligned)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(2, 132, 199);
  doc.text(header.doctorName || 'Doctor', A4_WIDTH - MARGIN_RIGHT, 13, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(header.qualifications || '', A4_WIDTH - MARGIN_RIGHT, 17.5, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Reg. No: ${header.registrationNumber || 'Pending'}`, A4_WIDTH - MARGIN_RIGHT, 22, { align: 'right' });

  // Divider Line
  doc.setDrawColor(203, 213, 225); // slate-300
  doc.setLineWidth(0.6);
  doc.line(MARGIN_LEFT, 26, A4_WIDTH - MARGIN_RIGHT, 26);

  // Document Title Badge
  doc.setFillColor(241, 245, 249); // slate-100
  doc.roundedRect(MARGIN_LEFT, 29, CONTENT_WIDTH, 7, 1.5, 1.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(documentTitle.toUpperCase(), A4_WIDTH / 2, 33.8, { align: 'center' });

  return 39; // Next Y coordinate
};

export const drawPatientBanner = (doc: jsPDF, patient: PatientDetails, startY: number): number => {
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(MARGIN_LEFT, startY, CONTENT_WIDTH, 17, 1, 1, 'FD');

  doc.setFontSize(8.5);
  
  // Row 1
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Patient Name: ', MARGIN_LEFT + 3, startY + 5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(patient.fullName ? patient.fullName.toUpperCase() : 'N/A', MARGIN_LEFT + 25, startY + 5);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Age / Sex: ', MARGIN_LEFT + 85, startY + 5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(`${patient.age || '-'} Y / ${patient.sex || '-'}`, MARGIN_LEFT + 102, startY + 5);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Date: ', A4_WIDTH - MARGIN_RIGHT - 38, startY + 5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(patient.visitDate || new Date().toISOString().split('T')[0], A4_WIDTH - MARGIN_RIGHT - 28, startY + 5);

  // Row 2
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Phone No: ', MARGIN_LEFT + 3, startY + 10.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(patient.phoneNumber || 'N/A', MARGIN_LEFT + 20, startY + 10.5);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Visit Type: ', MARGIN_LEFT + 85, startY + 10.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(patient.visitType || 'New', MARGIN_LEFT + 102, startY + 10.5);

  // Row 3: Address & Drug Allergies (Strict Medico-Legal requirement)
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Address: ', MARGIN_LEFT + 3, startY + 15);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  const addressText = patient.address ? patient.address.substring(0, 55) : 'Present in OPD';
  doc.text(addressText, MARGIN_LEFT + 18, startY + 15);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(185, 28, 28); // Red for allergies
  doc.text('Known Allergies: ', MARGIN_LEFT + 115, startY + 15);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(patient.knownAllergies && patient.knownAllergies !== 'NKDA' ? 185 : 30, 41, 59);
  doc.text(patient.knownAllergies || 'NKDA (No Known Drug Allergies)', MARGIN_LEFT + 142, startY + 15);

  return startY + 22;
};

export const drawDoctorSignatureBox = (doc: jsPDF, header: DoctorHeader, yPos: number): void => {
  // Ensure we stay within bottom margin
  const boxY = Math.max(yPos, A4_HEIGHT - 38);

  const boxWidth = 65;
  const boxHeight = 26;
  const boxX = A4_WIDTH - MARGIN_RIGHT - boxWidth;

  // Wet ink physical signature border box
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.4);
  doc.rect(boxX, boxY, boxWidth, boxHeight);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text('[ Physical Signature & Clinic Stamp ]', boxX + boxWidth / 2, boxY + 12, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(header.doctorName || 'Treating Physician', boxX + boxWidth / 2, boxY + boxHeight - 5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text(`Reg No: ${header.registrationNumber || ''}`, boxX + boxWidth / 2, boxY + boxHeight - 1.5, { align: 'center' });
};

export const drawFooter = (doc: jsPDF, pageNum: number, totalPages: number): void => {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text('Generated via OPD-Desk Clinical Workflow System', MARGIN_LEFT, A4_HEIGHT - 6);
  doc.text(`Page ${pageNum} of ${totalPages}`, A4_WIDTH - MARGIN_RIGHT, A4_HEIGHT - 6, { align: 'right' });
};
