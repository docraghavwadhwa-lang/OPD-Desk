import jsPDF from 'jspdf';
import { DoctorHeader } from '../../types/doctor';
import { PatientDetails } from '../../types/patient';

export const A4_WIDTH = 210;
export const A4_HEIGHT = 297;
export const MARGIN_LEFT = 14;
export const MARGIN_RIGHT = 14;
export const CONTENT_WIDTH = A4_WIDTH - MARGIN_LEFT - MARGIN_RIGHT; // 182mm

/**
 * Draws the clean, minimalist header:
 * - Left side: Clinic Name, Doctor Name, Qualifications, State Medical Council / NMC Reg No, Clinic Address & Contact
 * - Right side: Document Title (bold, crisp uppercase) and Consultation Date
 * - Thin horizontal divider
 */
export const drawHeader = (doc: jsPDF, header: DoctorHeader, documentTitle: string, consultationDate?: string): number => {
  const startY = 12;

  // Left: Clinic Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text(header.clinicName || 'OPD CLINICAL CARE', MARGIN_LEFT, startY);

  // Left: Doctor Name & Qualifications
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59); // slate-800
  const docTitle = header.doctorName ? (header.doctorName.startsWith('Dr') ? header.doctorName : `Dr. ${header.doctorName}`) : 'Dr. Treating Physician';
  doc.text(docTitle, MARGIN_LEFT, startY + 4.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105); // slate-600
  doc.text(header.qualifications || 'MBBS', MARGIN_LEFT, startY + 8.5);

  // Left: Medical Council Registration Number
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139); // slate-500
  const regText = `Reg. No: ${header.registrationNumber || 'Pending verification'}`;
  doc.text(regText, MARGIN_LEFT, startY + 12);

  // Left: Clinic Address & Contact
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  const contactParts = [
    header.clinicAddress,
    header.contactNumber ? `Ph: ${header.contactNumber}` : '',
    header.opdTimings ? `OPD: ${header.opdTimings}` : ''
  ].filter(Boolean).join(' | ');
  const splitContact = doc.splitTextToSize(contactParts || 'OPD Department', 110);
  doc.text(splitContact, MARGIN_LEFT, startY + 15.5);

  // Right side: Document Title (Crisp uppercase, right aligned)
  const rightX = A4_WIDTH - MARGIN_RIGHT;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text(documentTitle.toUpperCase(), rightX, startY + 1, { align: 'right' });

  // Right side: Consultation Date
  const dateStr = consultationDate || new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(`Date: ${dateStr}`, rightX, startY + 6, { align: 'right' });

  // Right side: OPD Token / Reference if needed
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text('OPD Medical Record', rightX, startY + 10, { align: 'right' });

  // Calculate divider Y based on left text height
  const leftBottomY = startY + 15.5 + (splitContact.length * 3.2);
  const dividerY = Math.max(leftBottomY + 1, startY + 19);

  // Thin clean horizontal divider
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.setLineWidth(0.25);
  doc.line(MARGIN_LEFT, dividerY, rightX, dividerY);

  return dividerY + 3; // next Y coordinate
};

/**
 * Draws the soft light-tinted summary strip for patient demographics:
 * Patient Name, Age/Sex, Phone, Visit Type, Address, and Drug Allergies
 */
export const drawPatientBanner = (doc: jsPDF, patient: PatientDetails, startY: number): number => {
  const stripHeight = 16.5;
  
  // Soft light-tinted strip
  doc.setFillColor(248, 250, 252); // slate-50 / soft light tint
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.setLineWidth(0.2);
  doc.roundedRect(MARGIN_LEFT, startY, CONTENT_WIDTH, stripHeight, 1, 1, 'FD');

  const line1Y = startY + 4.8;
  const line2Y = startY + 10;
  const line3Y = startY + 14.5;

  // --- Row 1: Name, Age/Sex, Visit Type ---
  // Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text('PATIENT:', MARGIN_LEFT + 3, line1Y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42); // slate-900
  const ptName = patient.fullName ? patient.fullName.toUpperCase() : 'ANONYMOUS';
  doc.text(ptName, MARGIN_LEFT + 18, line1Y);

  // Age / Sex
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('AGE / SEX:', MARGIN_LEFT + 85, line1Y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  const ageSex = `${patient.age ? `${patient.age} Y` : '-'} / ${patient.sex || '-'}`;
  doc.text(ageSex, MARGIN_LEFT + 103, line1Y);

  // Visit Type
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('VISIT:', MARGIN_LEFT + 140, line1Y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(patient.visitType || 'New Consultation', MARGIN_LEFT + 152, line1Y);

  // --- Row 2: Phone, Address ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('PHONE:', MARGIN_LEFT + 3, line2Y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(30, 41, 59);
  doc.text(patient.phoneNumber || 'N/A', MARGIN_LEFT + 18, line2Y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('ADDRESS:', MARGIN_LEFT + 85, line2Y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(30, 41, 59);
  const addr = patient.address ? patient.address.substring(0, 50) : 'OPD Consultation';
  doc.text(addr, MARGIN_LEFT + 103, line2Y);

  // --- Row 3: Drug Allergies Status (Strict Medico-Legal requirement) ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('ALLERGIES:', MARGIN_LEFT + 3, line3Y);

  const hasAllergies = patient.knownAllergies && patient.knownAllergies.trim() !== '' && patient.knownAllergies.toUpperCase() !== 'NKDA';
  if (hasAllergies) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(220, 38, 38); // red-600
    doc.text(`[!] ${patient.knownAllergies}`, MARGIN_LEFT + 22, line3Y);
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    doc.text('NKDA (No Known Drug Allergies)', MARGIN_LEFT + 22, line3Y);
  }

  // Consultation Date on right of row 3
  if (patient.visitDate) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(`OPD Date: ${patient.visitDate}`, A4_WIDTH - MARGIN_RIGHT - 3, line3Y, { align: 'right' });
  }

  return startY + stripHeight + 4;
};

/**
 * Draws a clean, minimalist section title with a thin horizontal divider
 */
export const drawSectionHeader = (doc: jsPDF, title: string, y: number): number => {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59); // slate-800
  doc.text(title.toUpperCase(), MARGIN_LEFT, y);

  // Thin clean horizontal rule underneath
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.setLineWidth(0.2);
  doc.line(MARGIN_LEFT, y + 1.8, A4_WIDTH - MARGIN_RIGHT, y + 1.8);

  return y + 5.5;
};

/**
 * Draws the clean physical signature & stamp block at the bottom right
 */
export const drawDoctorSignatureBox = (doc: jsPDF, header: DoctorHeader, yPos?: number): void => {
  const boxWidth = 62;
  const boxHeight = 25;
  const boxX = A4_WIDTH - MARGIN_RIGHT - boxWidth;
  const targetY = yPos !== undefined ? Math.max(yPos, A4_HEIGHT - 38) : A4_HEIGHT - 36;

  // Thin clean border
  doc.setDrawColor(203, 213, 225); // slate-300
  doc.setLineWidth(0.25);
  doc.roundedRect(boxX, targetY, boxWidth, boxHeight, 1, 1, 'D');

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6.8);
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text('Doctor\'s Physical Signature & Stamp', boxX + boxWidth / 2, targetY + 11, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42); // slate-900
  const docName = header.doctorName ? (header.doctorName.startsWith('Dr') ? header.doctorName : `Dr. ${header.doctorName}`) : 'Treating Physician';
  doc.text(docName, boxX + boxWidth / 2, targetY + boxHeight - 5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text(`Reg. No: ${header.registrationNumber || 'N/A'}`, boxX + boxWidth / 2, targetY + boxHeight - 1.5, { align: 'center' });
};

/**
 * Draws the clean, minimalist page footer
 */
export const drawFooter = (doc: jsPDF, pageNum: number, totalPages: number): void => {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text('OPD-Desk Clinical Workflow System', MARGIN_LEFT, A4_HEIGHT - 6);
  doc.text(`Page ${pageNum} of ${totalPages}`, A4_WIDTH - MARGIN_RIGHT, A4_HEIGHT - 6, { align: 'right' });
};
