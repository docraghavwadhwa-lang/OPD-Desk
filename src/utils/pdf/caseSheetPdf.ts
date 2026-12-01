import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DoctorHeader } from '../../types/doctor';
import { PatientDetails } from '../../types/patient';
import { ClinicalWorkflowState } from '../../types/clinical';
import { MedicationItem } from '../../types/prescription';
import { LabOrderItem, LabDepartment } from '../../types/labs';
import { AdviceDetails } from '../../types';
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
  drawHeader,
  drawPatientBanner,
  drawSectionHeader,
  drawDoctorSignatureBox,
  drawFooter,
} from './pdfBase';
import { BILINGUAL_ADVICE_PRESETS, TIMING_TRANSLATIONS } from '../../data/bilingualAdvice';

export const generateCaseSheetPdf = (
  doctorHeader: DoctorHeader,
  patient: PatientDetails,
  clinical: ClinicalWorkflowState,
  medications: MedicationItem[],
  labOrders: LabOrderItem[],
  advice: AdviceDetails
): jsPDF => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const checkPageBreak = (neededHeight: number): void => {
    if (currentY + neededHeight > A4_HEIGHT - 38) {
      doc.addPage();
      currentY = drawHeader(doc, doctorHeader, 'OPD VISIT SHEET', patient.visitDate, patient.visitTime);
      currentY = drawPatientBanner(doc, patient, currentY);
    }
  };

  // Helper to draw Doctor's Remarks block
  const renderRemarksBlock = () => {
    if (!clinical.remarks?.content?.trim()) return;
    const title = clinical.remarks.title?.trim() || "Doctor's Remarks";
    const splitContent = doc.splitTextToSize(clinical.remarks.content, CONTENT_WIDTH - 8);
    const boxHeight = splitContent.length * 3.5 + 8;
    checkPageBreak(boxHeight + 10);
    currentY = drawSectionHeader(doc, title.toUpperCase(), currentY);

    doc.setFillColor(...COLOR_STRIP_BG);
    doc.setDrawColor(...COLOR_PRIMARY);
    doc.setLineWidth(0.2);
    doc.roundedRect(MARGIN_LEFT, currentY, CONTENT_WIDTH, boxHeight, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_CHARCOAL);
    doc.text(splitContent, MARGIN_LEFT + 4, currentY + 5);
    currentY += boxHeight + 2;
  };

  // 1. Initial Page Header & Patient Strip
  let currentY = drawHeader(doc, doctorHeader, 'OPD VISIT SHEET', patient.visitDate, patient.visitTime);
  currentY = drawPatientBanner(doc, patient, currentY);

  // 1.5 Obstetric / Antenatal Record Block (ANC)
  const isPregnant =
    patient.isPregnant === 'Yes' ||
    patient.isPregnant === true ||
    (patient.sex === 'Female' && Boolean(patient.edd || patient.sedd || patient.llmp));

  if (isPregnant) {
    checkPageBreak(22);
    currentY = drawSectionHeader(doc, 'Obstetric / Antenatal Record (ANC)', currentY);

    const ancBoxHeight = 14;
    doc.setFillColor(...COLOR_STRIP_BG);
    doc.setDrawColor(...COLOR_PRIMARY);
    doc.setLineWidth(0.2);
    doc.roundedRect(MARGIN_LEFT, currentY, CONTENT_WIDTH, ancBoxHeight, 1.5, 1.5, 'FD');

    const colW = CONTENT_WIDTH / 4;
    // Col 1: LMP
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...COLOR_SLATE_500);
    doc.text('LMP (LAST PERIOD)', MARGIN_LEFT + 3, currentY + 4.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLOR_CHARCOAL);
    doc.text(patient.lmp || '—', MARGIN_LEFT + 3, currentY + 9.5);

    // Col 2: LLMP
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...COLOR_SLATE_500);
    doc.text('LLMP (PREVIOUS)', MARGIN_LEFT + colW + 3, currentY + 4.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLOR_CHARCOAL);
    doc.text(patient.llmp || '—', MARGIN_LEFT + colW + 3, currentY + 9.5);

    // Col 3: EDD
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...COLOR_SLATE_500);
    doc.text('EDD (NAEGELE)', MARGIN_LEFT + colW * 2 + 3, currentY + 4.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLOR_PRIMARY);
    doc.text(patient.edd || '—', MARGIN_LEFT + colW * 2 + 3, currentY + 9.5);

    // Col 4: SEDD
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...COLOR_SLATE_500);
    doc.text('SEDD (SCAN)', MARGIN_LEFT + colW * 3 + 3, currentY + 4.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLOR_CHARCOAL);
    doc.text(patient.sedd || '—', MARGIN_LEFT + colW * 3 + 3, currentY + 9.5);

    currentY += ancBoxHeight + 2;
  }

  // 2. Chief Complaints & Micro-HOPI
  if (clinical.chiefComplaints.length > 0) {
    checkPageBreak(25);
    currentY = drawSectionHeader(doc, 'Chief Complaints & History of Present Illness (Micro-HOPI)', currentY);

    clinical.chiefComplaints.forEach((c) => {
      const hopi = clinical.microHopi[c.name] || ({} as any);
      const durOnset = [hopi.duration, hopi.onsetCourse].filter(Boolean).join(' • ');
      const factors = [
        hopi.aggravating ? `Aggravating: ${hopi.aggravating}` : null,
        hopi.relieving ? `Relieving: ${hopi.relieving}` : null,
        hopi.others ? `Note: ${hopi.others}` : null,
      ].filter(Boolean).join(' | ');

      const factorLines = factors ? doc.splitTextToSize(factors, CONTENT_WIDTH - 6) : [];
      const blockHeight = 5.5 + (factorLines.length * 3.2) + 2.5;

      checkPageBreak(blockHeight);

      // Soft row block
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(...COLOR_HAIRLINE);
      doc.setLineWidth(0.2);
      doc.roundedRect(MARGIN_LEFT, currentY, CONTENT_WIDTH, blockHeight - 1, 0.8, 0.8, 'FD');

      // Left teal border accent
      doc.setDrawColor(...COLOR_PRIMARY);
      doc.setLineWidth(0.8);
      doc.line(MARGIN_LEFT, currentY, MARGIN_LEFT, currentY + blockHeight - 1);

      // Line 1: Symptom name & duration/onset
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...COLOR_CHARCOAL);
      doc.text(c.name.toUpperCase(), MARGIN_LEFT + 3, currentY + 3.8);

      if (durOnset) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...COLOR_PRIMARY);
        doc.text(durOnset, MARGIN_LEFT + CONTENT_WIDTH - 3, currentY + 3.8, { align: 'right' });
      }

      // Line 2: Factors
      if (factorLines.length > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(...COLOR_SLATE_600);
        doc.text(factorLines, MARGIN_LEFT + 3, currentY + 7);
      }

      currentY += blockHeight;
    });

    currentY += 1.5;
    if (clinical.remarks?.placement === 'after_complaints') {
      renderRemarksBlock();
    }
  }

  // 3. Pertinent Clinical History (Deduplicated & Vertically Arranged)
  const cleanHistoryItem = (item: string): string => {
    let text = item.trim();
    if (/sudden onset vs gradual/i.test(text) || /relationship to meals/i.test(text)) {
      return '';
    }
    text = text.replace(/^(history of|h\/o|known)\s+/i, '');
    if (!text) return '';
    return text.charAt(0).toLowerCase() + text.slice(1);
  };

  const pertinentEntries = Object.entries(clinical.pertinentHistory || {});
  const rawPositive = pertinentEntries
    .filter(([_, s]) => s === 'yes')
    .map(([item]) => cleanHistoryItem(item))
    .filter(Boolean);
  const rawNegative = pertinentEntries
    .filter(([_, s]) => s === 'no')
    .map(([item]) => cleanHistoryItem(item))
    .filter(Boolean);

  const positiveHistoryList = Array.from(new Set(rawPositive));
  const negativeHistoryList = Array.from(new Set(rawNegative)).filter(
    (item) => !positiveHistoryList.includes(item)
  );

  if (positiveHistoryList.length > 0 || negativeHistoryList.length > 0) {
    checkPageBreak(18);
    currentY = drawSectionHeader(doc, 'Pertinent Clinical History', currentY);

    if (positiveHistoryList.length > 0) {
      positiveHistoryList.forEach((item) => {
        checkPageBreak(5);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(...COLOR_PRIMARY);
        doc.text('• History of: ', MARGIN_LEFT + 2, currentY);

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...COLOR_CHARCOAL);
        doc.text(item, MARGIN_LEFT + 20, currentY);
        currentY += 4;
      });
    }

    if (negativeHistoryList.length > 0) {
      negativeHistoryList.forEach((item) => {
        checkPageBreak(5);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(...COLOR_SLATE_500);
        doc.text('• No history of: ', MARGIN_LEFT + 2, currentY);

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...COLOR_CHARCOAL);
        doc.text(item, MARGIN_LEFT + 24, currentY);
        currentY += 4;
      });
    }

    currentY += 1;
  }

  // 4. Past Medical History & Family History
  const hasPast = clinical.pastHistory?.selected?.length > 0 || Boolean(clinical.pastHistory?.others);
  const hasFamily = clinical.familyHistory?.selected?.length > 0 || Boolean(clinical.familyHistory?.others);

  if (hasPast || hasFamily) {
    checkPageBreak(18);
    currentY = drawSectionHeader(doc, 'Past Medical & Family History', currentY);

    if (hasPast) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...COLOR_PRIMARY);
      doc.text('Past Illnesses: ', MARGIN_LEFT, currentY);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...COLOR_CHARCOAL);
      const pastStr = [...(clinical.pastHistory.selected || []), clinical.pastHistory.others].filter(Boolean).join(', ');
      const splitPast = doc.splitTextToSize(pastStr, CONTENT_WIDTH - 24);
      doc.text(splitPast, MARGIN_LEFT + 22, currentY);
      currentY += Math.max(splitPast.length * 3.5, 4);
    }

    if (hasFamily) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...COLOR_SLATE_500);
      doc.text('Family History: ', MARGIN_LEFT, currentY);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...COLOR_CHARCOAL);
      const famStr = [...(clinical.familyHistory.selected || []), clinical.familyHistory.others].filter(Boolean).join(', ');
      const splitFam = doc.splitTextToSize(famStr, CONTENT_WIDTH - 24);
      doc.text(splitFam, MARGIN_LEFT + 22, currentY);
      currentY += Math.max(splitFam.length * 3.5, 4);
    }

    currentY += 1;
  }

  // 5. Vitals & Physical Examination
  const v = clinical.vitalsAndExam || ({} as any);
  const vitalsTokens = [
    v.bp ? `BP: ${v.bp} mmHg` : null,
    v.pulse ? `Pulse: ${v.pulse} /min` : null,
    v.temp ? `Temp: ${v.temp} ${v.tempUnit || "°F"}` : null,
    v.height ? `Height: ${v.height} cm` : null,
    v.spo2 ? `SpO2: ${v.spo2}%` : null,
    v.rr ? `RR: ${v.rr} /min` : null,
    v.weight ? `Wt: ${v.weight} kg` : null,
    v.bmi ? `BMI: ${v.bmi}` : null,
  ].filter(Boolean);

  const cvsText = v.cvs?.trim() || 'S1, S2 heard, no murmur';
  const rsText = v.rs?.trim() || 'Bilateral vesicular breath sounds (NVBS), clear';
  const paText = v.pa?.trim() || 'Soft, non-tender, no organomegaly';
  const cnsText = v.cns?.trim() || 'Conscious, oriented, no focal deficit';

  checkPageBreak(22);
  currentY = drawSectionHeader(doc, 'Vitals & Physical Examination', currentY);

  if (vitalsTokens.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLOR_CHARCOAL);
    doc.text(vitalsTokens.join('   |   '), MARGIN_LEFT, currentY);
    currentY += 4.5;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(...COLOR_SLATE_500);
  doc.text('SYSTEMIC EXAMINATION:', MARGIN_LEFT, currentY);
  currentY += 3.2;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...COLOR_SLATE_600);
  doc.text(`• CVS: ${cvsText}   |   RS: ${rsText}`, MARGIN_LEFT, currentY);
  currentY += 3.5;
  doc.text(`• P/A: ${paText}   |   CNS: ${cnsText}`, MARGIN_LEFT, currentY);
  currentY += 3.5;

  if (v.examOthers && v.examOthers.trim()) {
    doc.text(`• Other: ${v.examOthers.trim()}`, MARGIN_LEFT, currentY);
    currentY += 3.5;
  }

  currentY += 1.5;

  // 6. Provisional / Working Diagnosis
  const diagnoses = [
    ...(clinical.workingDiagnosis?.selected || []),
    clinical.workingDiagnosis?.others,
  ].filter(Boolean);

  if (diagnoses.length > 0) {
    checkPageBreak(14);
    currentY = drawSectionHeader(doc, 'Provisional / Working Diagnosis', currentY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLOR_CHARCOAL);
    const diagStr = diagnoses.join('; ');
    const splitDiag = doc.splitTextToSize(diagStr, CONTENT_WIDTH);
    doc.text(splitDiag, MARGIN_LEFT, currentY);
    currentY += (splitDiag.length * 4) + 2;
  }

  // 7. Prescribed Medications Table (Without Serial Numbers)
  if (medications.length > 0) {
    checkPageBreak(30);
    currentY = drawSectionHeader(doc, 'Prescribed Medications (Rx)', currentY);

    const tableBody = medications.map((m) => {
      const drugCol = m.brandName ? `${m.genericName}\n(Brand: ${m.brandName.toUpperCase()})` : m.genericName;
      const formStr = m.strength ? `${m.dosageForm} ${m.strength}` : m.dosageForm;
      const timingHin = advice.isBilingual && TIMING_TRANSLATIONS[m.timing]
        ? `\n${TIMING_TRANSLATIONS[m.timing]}`
        : '';
      const freqCol = `${m.frequency} • ${m.timing}${timingHin}`;

      return [
        drugCol,
        formStr,
        freqCol,
        m.duration,
        m.totalQuantity,
      ];
    });

    autoTable(doc, {
      startY: currentY,
      head: [['Generic Medicine', 'Form & Strength', 'Frequency & Timing', 'Duration', 'Total Qty']],
      body: tableBody,
      theme: 'plain',
      margin: { left: MARGIN_LEFT, right: MARGIN_RIGHT },
      styles: {
        fontSize: 7.5,
        cellPadding: 1.8,
        textColor: [...COLOR_CHARCOAL],
        lineColor: [...COLOR_HAIRLINE],
        lineWidth: 0.15,
      },
      headStyles: {
        fillColor: [...COLOR_STRIP_BG],
        textColor: [...COLOR_PRIMARY],
        fontStyle: 'bold',
        fontSize: 7.5,
      },
      columnStyles: {
        0: { cellWidth: 55, fontStyle: 'bold' },
        1: { cellWidth: 32 },
        2: { cellWidth: 48 },
        3: { cellWidth: 24 },
        4: { cellWidth: 23, halign: 'right', fontStyle: 'bold' },
      },
      didDrawPage: () => {
        // Suppress default footers
      },
    });

    currentY = (doc as any).lastAutoTable.finalY + 4;
  }

  // 8. Ordered Investigations (Without Serial Numbers)
  if (labOrders.length > 0) {
    checkPageBreak(25);
    currentY = drawSectionHeader(doc, `Ordered Investigations (${labOrders.length})`, currentY);

    const depts: LabDepartment[] = ['Biochemistry', 'Pathology', 'Microbiology'];
    depts.forEach((d) => {
      const tests = labOrders.filter((o) => o.department === d);
      if (tests.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(...COLOR_PRIMARY);
        doc.text(`${d.toUpperCase()}:`, MARGIN_LEFT, currentY);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...COLOR_CHARCOAL);
        const testNames = tests.map((t) => t.testName).join('   •   ');
        const splitTests = doc.splitTextToSize(testNames, CONTENT_WIDTH - 30);
        doc.text(splitTests, MARGIN_LEFT + 28, currentY);
        currentY += Math.max(splitTests.length * 3.5, 4);
      }
    });

    currentY += 2;
  }

  // 9. Advice & Follow-Up
  const selectedAdvice = (advice.generalAdvice || [])
    .map((id) => BILINGUAL_ADVICE_PRESETS.find((p) => p.id === id))
    .filter(Boolean);

  const selectedRedFlags = (advice.redFlags || [])
    .map((id) => BILINGUAL_ADVICE_PRESETS.find((p) => p.id === id))
    .filter(Boolean);

  if (selectedAdvice.length > 0 || selectedRedFlags.length > 0 || advice.customAdvice || advice.followUp) {
    checkPageBreak(25);
    currentY = drawSectionHeader(doc, 'Advice & Follow-Up Instructions', currentY);

    selectedAdvice.forEach((item) => {
      checkPageBreak(8);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...COLOR_CHARCOAL);
      doc.text(`• ${item!.english}`, MARGIN_LEFT + 2, currentY);
      currentY += 3.5;

      if (advice.isBilingual && item!.hindi) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7);
        doc.setTextColor(...COLOR_PRIMARY);
        doc.text(item!.hindi, MARGIN_LEFT + 5, currentY);
        currentY += 3.5;
      }
    });

    if (advice.customAdvice) {
      checkPageBreak(6);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...COLOR_CHARCOAL);
      doc.text(`• ${advice.customAdvice}`, MARGIN_LEFT + 2, currentY);
      currentY += 4;
    }

    selectedRedFlags.forEach((item) => {
      checkPageBreak(8);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...COLOR_PRIMARY);
      doc.text(`• ${item!.english}`, MARGIN_LEFT + 2, currentY);
      currentY += 3.5;

      if (advice.isBilingual && item!.hindi) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7);
        doc.setTextColor(...COLOR_PRIMARY);
        doc.text(item!.hindi, MARGIN_LEFT + 6, currentY);
        currentY += 3.5;
      }
    });

    if (advice.followUp) {
      checkPageBreak(8);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...COLOR_PRIMARY);
      doc.text(`Review / Follow-Up: ${advice.followUp}`, MARGIN_LEFT + 2, currentY);
      currentY += 5;
    }
  }

  // 10. Clean Physical Signature Line (Anchored bottom right)
  drawDoctorSignatureBox(doc, doctorHeader, currentY + 6);
  drawFooter(doc, doctorHeader);

  return doc;
};
