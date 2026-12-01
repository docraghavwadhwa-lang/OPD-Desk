import jsPDF from 'jspdf';
import { DoctorHeader } from '../../types/doctor';
import { PatientDetails } from '../../types/patient';
import { formatDisplayTime } from '../age';

export const A4_WIDTH = 210;
export const A4_HEIGHT = 297;
export const MARGIN_LEFT = 14;
export const MARGIN_RIGHT = 14;
export const CONTENT_WIDTH = A4_WIDTH - MARGIN_LEFT - MARGIN_RIGHT; // 182mm

// Minimalist Color Palette (Strictly No Red, No Green)
export const COLOR_PRIMARY = [1, 60, 68] as const;      // #013c44 deep slate-teal
export const COLOR_MUTED_TEAL = [75, 160, 159] as const; // #4ba09f muted teal
export const COLOR_CHARCOAL = [31, 41, 55] as const;     // #1f2937 dark charcoal
export const COLOR_SLATE_600 = [71, 85, 105] as const;   // #475569 slate-600
export const COLOR_SLATE_500 = [100, 116, 139] as const; // #64748b slate-500
export const COLOR_HAIRLINE = [226, 232, 240] as const;  // #e2e8f0 border hairline
export const COLOR_STRIP_BG = [241, 251, 253] as const;  // #f1fbfd soft ice-blue/teal tint
export const COLOR_STRIP_BORDER = [209, 240, 244] as const; // #d1f0f4

/**
 * Draws the clean, minimalist header:
 * - Left side: Clinic Name, Doctor Name, Qualifications, Optional NMC Reg No, Clinic Address, Contact, OPD timings (single line)
 * - Right side: Document Title and Consultation Date
 * - Thin horizontal hairline divider
 */
export const drawHeader = (doc: jsPDF, header: DoctorHeader, documentTitle: string, consultationDate?: string, consultationTime?: string): number => {
  const startY = 13;

  // Left: Clinic Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...COLOR_PRIMARY);
  doc.text(header.clinicName || 'OPD CLINICAL CARE', MARGIN_LEFT, startY);

  // Left: Doctor Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLOR_CHARCOAL);
  const docTitle = header.doctorName
    ? (header.doctorName.startsWith('Dr') ? header.doctorName : `Dr. ${header.doctorName}`)
    : 'Dr. Treating Physician';
  doc.text(docTitle, MARGIN_LEFT, startY + 4.5);

  // Left: Qualifications
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...COLOR_SLATE_600);
  doc.text(header.qualifications || 'MBBS, MD', MARGIN_LEFT, startY + 8.2);

  let currentY = startY + 11.5;

  // Left: Optional Medical Council Registration Number (Only if entered!)
  if (header.registrationNumber && header.registrationNumber.trim() !== '') {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...COLOR_PRIMARY);
    doc.text(`Reg. No: ${header.registrationNumber}`, MARGIN_LEFT, currentY);
    currentY += 3.5;
  }

  // Left: Clinic Address & Contact
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...COLOR_SLATE_500);
  const contactText = [header.clinicAddress, header.contactNumber ? `Ph: ${header.contactNumber}` : ''].filter(Boolean).join(' • ');
  const splitContact = doc.splitTextToSize(contactText || 'OPD Consultation', 115);
  doc.text(splitContact, MARGIN_LEFT, currentY);
  currentY += splitContact.length * 3;

  // Left: OPD Timings on a single unbroken line
  if (header.opdTimings && header.opdTimings.trim() !== '') {
    doc.text(`OPD: ${header.opdTimings}`, MARGIN_LEFT, currentY);
    currentY += 3.2;
  }

  // Right side: Document Title (Crisp uppercase, right aligned)
  const rightX = A4_WIDTH - MARGIN_RIGHT;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...COLOR_PRIMARY);
  doc.text(documentTitle.toUpperCase(), rightX, startY + 1, { align: 'right' });

  // Right side: Consultation Date
  const dateStr = consultationDate || new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...COLOR_SLATE_600);
  doc.text(`Consultation Date: ${dateStr}`, rightX, startY + 5.5, { align: 'right' });

  // Right side: Consultation Time
  if (consultationTime) {
    const displayTime = formatDisplayTime(consultationTime);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_SLATE_600);
    doc.text(`Consultation Time: ${displayTime}`, rightX, startY + 9.5, { align: 'right' });
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...COLOR_MUTED_TEAL);
    doc.text('OPD Medical Record', rightX, startY + 9.5, { align: 'right' });
  }

  // Hairline divider
  const dividerY = Math.max(currentY + 1, startY + 20);
  doc.setDrawColor(...COLOR_HAIRLINE);
  doc.setLineWidth(0.2);
  doc.line(MARGIN_LEFT, dividerY, rightX, dividerY);

  return dividerY + 3;
};

/**
 * Draws the soft ice-blue/teal tinted patient strip (#f1fbfd):
 * Patient Name, UHID, Age/Sex, Occupation, Phone, Address, Allergies, Consultation Date.
 */
export const drawPatientBanner = (doc: jsPDF, patient: PatientDetails, startY: number): number => {
  const stripHeight = 17;

  // Soft tint background & hairline border
  doc.setFillColor(...COLOR_STRIP_BG);
  doc.setDrawColor(...COLOR_STRIP_BORDER);
  doc.setLineWidth(0.25);
  doc.roundedRect(MARGIN_LEFT, startY, CONTENT_WIDTH, stripHeight, 1, 1, 'FD');

  const line1Y = startY + 4.8;
  const line2Y = startY + 10;
  const line3Y = startY + 14.8;

  // --- Row 1: Patient Name, UHID, Age/Sex, Visit Type ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...COLOR_SLATE_500);
  doc.text('PATIENT:', MARGIN_LEFT + 3, line1Y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLOR_CHARCOAL);
  const ptName = patient.fullName ? patient.fullName.toUpperCase() : 'ANONYMOUS';
  doc.text(ptName, MARGIN_LEFT + 17, line1Y);

  // UHID
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...COLOR_SLATE_500);
  doc.text('UHID:', MARGIN_LEFT + 75, line1Y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...COLOR_PRIMARY);
  doc.text(patient.uhid || 'UHID-2026-0001', MARGIN_LEFT + 85, line1Y);

  // Age / Sex
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...COLOR_SLATE_500);
  doc.text('AGE/SEX:', MARGIN_LEFT + 122, line1Y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...COLOR_CHARCOAL);
  const formattedAge = patient.age
    ? (patient.age.includes('Y') || patient.age.includes('M') || patient.age.includes('D') ? patient.age : `${patient.age} Y`)
    : '-';
  const ageSex = `${formattedAge} / ${patient.sex || '-'}`;
  doc.text(ageSex, MARGIN_LEFT + 138, line1Y);

  // Visit Type
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...COLOR_PRIMARY);
  doc.text(patient.visitType || 'New Visit', A4_WIDTH - MARGIN_RIGHT - 3, line1Y, { align: 'right' });

  // --- Row 2: Phone, Occupation, Address ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...COLOR_SLATE_500);
  doc.text('PHONE:', MARGIN_LEFT + 3, line2Y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...COLOR_CHARCOAL);
  doc.text(patient.phoneNumber || 'N/A', MARGIN_LEFT + 17, line2Y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...COLOR_SLATE_500);
  doc.text('OCCUPATION:', MARGIN_LEFT + 75, line2Y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...COLOR_CHARCOAL);
  doc.text(patient.occupation || 'Not Specified', MARGIN_LEFT + 97, line2Y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...COLOR_SLATE_500);
  doc.text('ADDR:', MARGIN_LEFT + 135, line2Y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...COLOR_CHARCOAL);
  const addr = patient.address ? patient.address.substring(0, 30) : 'OPD Consultation';
  doc.text(addr, MARGIN_LEFT + 146, line2Y);

  // --- Row 3: Drug Allergies (Strictly no red or green) ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...COLOR_SLATE_500);
  doc.text('ALLERGIES:', MARGIN_LEFT + 3, line3Y);

  const hasAllergies = patient.knownAllergies &&
    patient.knownAllergies.trim() !== '' &&
    patient.knownAllergies.toUpperCase() !== 'NKDA';

  if (hasAllergies) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLOR_PRIMARY); // Deep slate-teal
    doc.text(`${patient.knownAllergies}`, MARGIN_LEFT + 20, line3Y);
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLOR_CHARCOAL);
    doc.text('NKDA (No Known Drug Allergies)', MARGIN_LEFT + 20, line3Y);
  }



  return startY + stripHeight + 4;
};

/**
 * Draws a clean, minimalist section title with thin hairline divider
 */
export const drawSectionHeader = (doc: jsPDF, title: string, y: number): number => {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLOR_PRIMARY);
  doc.text(title.toUpperCase(), MARGIN_LEFT, y);

  doc.setDrawColor(...COLOR_HAIRLINE);
  doc.setLineWidth(0.2);
  doc.line(MARGIN_LEFT, y + 1.8, A4_WIDTH - MARGIN_RIGHT, y + 1.8);

  return y + 5.5;
};

/**
 * Draws the clean physical signature line anchored near the bottom right:
 * Horizontal signature line above Doctor's Name, Qualifications, and Reg No (if entered).
 * No stamp box, no "Doctor's Physical Signature & Stamp" text.
 */
export const drawDoctorSignatureBox = (doc: jsPDF, header: DoctorHeader, yPos?: number): void => {
  const lineLength = 48;
  const rightX = A4_WIDTH - MARGIN_RIGHT;
  const lineStartX = rightX - lineLength;
  const targetY = yPos !== undefined ? Math.max(yPos, A4_HEIGHT - 32) : A4_HEIGHT - 30;

  // Clean horizontal signature line
  doc.setDrawColor(...COLOR_SLATE_500);
  doc.setLineWidth(0.3);
  doc.line(lineStartX, targetY, rightX, targetY);

  // Doctor Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLOR_CHARCOAL);
  const docName = header.doctorName
    ? (header.doctorName.startsWith('Dr') ? header.doctorName : `Dr. ${header.doctorName}`)
    : 'Treating Physician';
  doc.text(docName, rightX, targetY + 4, { align: 'right' });

  // Qualifications
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...COLOR_SLATE_600);
  doc.text(header.qualifications || 'MBBS, MD', rightX, targetY + 7.5, { align: 'right' });

  // Reg. No (Only if entered!)
  if (header.registrationNumber && header.registrationNumber.trim() !== '') {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...COLOR_PRIMARY);
    doc.text(`Reg. No: ${header.registrationNumber}`, rightX, targetY + 10.5, { align: 'right' });
  }
};

/**
 * Empty footer function to keep A4 clean (no "Page 1 of 1" and no app name per Requirement 2)
 */
/**
 * Adds the same minimal follow-up note to every PDF page, without page numbers or app branding.
 */
export const drawFooter = (doc: jsPDF, _header?: DoctorHeader, _pageNum?: number, _totalPages?: number): void => {
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    // Subtle hairline divider rule (0.2mm)
    doc.setDrawColor(1, 60, 68);
    doc.setLineWidth(0.15);
    doc.line(MARGIN_LEFT, 287, MARGIN_LEFT + CONTENT_WIDTH, 287);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Please bring this OPD visit sheet on your follow-up', 105, 291.5, { align: 'center' });
  }
};
