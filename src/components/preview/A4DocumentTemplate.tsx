import React from 'react';
import { DoctorHeader } from '../../types/doctor';
import { PatientDetails } from '../../types/patient';
import { ClinicalWorkflowState } from '../../types/clinical';
import { MedicationItem } from '../../types/prescription';
import { LabOrderItem, LabDepartment } from '../../types/labs';
import { AdviceDetails } from '../../types';
import { calculateGestationalAge } from '../../utils/obstetric';
import { calculateExactAge, formatDisplayTime } from '../../utils/age';
import {
  BILINGUAL_ADVICE_PRESETS,
  TIMING_TRANSLATIONS,
  getActiveLabPrerequisites,
} from '../../data/bilingualAdvice';
import { regionalText, getRegionalLanguage } from '../../data/regionalLanguages';

export type A4DocType = 'record' | 'prescription' | 'labs';

interface A4DocumentTemplateProps {
  type: A4DocType;
  doctorHeader: DoctorHeader;
  patient: PatientDetails;
  clinical: ClinicalWorkflowState;
  medications: MedicationItem[];
  labOrders: LabOrderItem[];
  advice: AdviceDetails;
}

export const A4DocumentTemplate: React.FC<A4DocumentTemplateProps> = ({
  type,
  doctorHeader,
  patient,
  clinical,
  medications,
  labOrders,
  advice,
}) => {
  const regionalLang = doctorHeader.regionalLanguage;
  // Bilingual = English + the regional language the doctor picked in Settings
  const isBilingual = advice.isBilingual && getRegionalLanguage(regionalLang) !== null;
  const rt = (key: string, hindi?: string) => regionalText(regionalLang, key, hindi);

  // Document Title per exact specification: Sheet 1 is named "OPD VISIT SHEET"
  const documentTitle =
    type === 'record'
      ? 'OPD VISIT SHEET'
      : type === 'prescription'
      ? 'PRESCRIPTION SLIP'
      : 'LAB ORDERS';

  const consultationDate =
    patient.visitDate ||
    new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  const consultationTime = formatDisplayTime(patient.visitTime);

  const exactAgeDisplay = (() => {
    if (patient.dob) {
      const calc = calculateExactAge(patient.dob, patient.visitDate);
      if (calc?.formatted) return calc.formatted;
    }
    if (patient.age) {
      if (patient.age.includes('Y') || patient.age.includes('M') || patient.age.includes('D')) {
        return patient.age;
      }
      return `${patient.age} Y`;
    }
    return '—';
  })();

  // Doctor credentials
  const docName = doctorHeader.doctorName
    ? doctorHeader.doctorName.startsWith('Dr')
      ? doctorHeader.doctorName
      : `Dr. ${doctorHeader.doctorName}`
    : 'Dr. Treating Physician';
  const hasRegNo = Boolean(
    doctorHeader.showRegistrationOnPdf !== false &&
      doctorHeader.registrationNumber &&
      doctorHeader.registrationNumber.trim() !== ''
  );

  // Allergies text (strictly no red or green)
  const hasAllergies = Boolean(
    patient.knownAllergies &&
      patient.knownAllergies.trim() !== '' &&
      patient.knownAllergies.toUpperCase() !== 'NKDA'
  );

  // Grouped Lab Orders
  const depts: LabDepartment[] = ['Biochemistry', 'Pathology', 'Microbiology'];
  const customOrders = labOrders.filter(
    (o) => !depts.includes(o.department as LabDepartment)
  );

  // Active Lab Prerequisites
  const activePrereqs = getActiveLabPrerequisites(labOrders);

  // 1. Pertinent History processing: deduplicate, clean phrases, filter non-history qualifiers
  const cleanHistoryItem = (item: string): string => {
    let text = item.trim();
    if (/sudden onset vs gradual/i.test(text) || /relationship to meals/i.test(text)) {
      return '';
    }
    text = text.replace(/^(history of|h\/o|known)\s+/i, '');
    if (!text) return '';
    text = text.replace(/\s+/g, ' ');
    return text.charAt(0).toLowerCase() + text.slice(1);
  };

  const pertinentEntries = Object.entries(clinical.pertinentHistory || {});
  const rawPositive = pertinentEntries
    .filter(([_, status]) => status === 'yes')
    .map(([item]) => cleanHistoryItem(item))
    .filter(Boolean);
  const rawNegative = pertinentEntries
    .filter(([_, status]) => status === 'no')
    .map(([item]) => cleanHistoryItem(item))
    .filter(Boolean);

  const positiveHistoryList = Array.from(new Set(rawPositive));
  const negativeHistoryList = Array.from(new Set(rawNegative)).filter(
    (item) => !positiveHistoryList.includes(item)
  );

  // 2. Obstetric / Pregnancy state
  const isPregnant =
    patient.isPregnant === 'Yes' ||
    patient.isPregnant === true ||
    (patient.sex === 'Female' && Boolean(patient.edd || patient.sedd || patient.llmp));
  const gestationalAge = patient.lmp ? calculateGestationalAge(patient.lmp, patient.visitDate) : '';

  // 3. Custom Doctor Remarks block renderer
  const renderRemarksBlock = () => {
    if (!clinical.remarks?.content?.trim()) return null;
    const title = clinical.remarks.title?.trim() || "DOCTOR'S REMARKS";
    return (
      <div className="space-y-1 a4-avoid-break-inside a4-remarks-block" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
        <div className="text-[9.5px] font-bold text-[#013c44] tracking-wider uppercase border-b border-[#013c44]/20 pb-0.5 a4-section-heading" style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}>
          {title}
        </div>
        <div className="py-1.5 px-2.5 rounded bg-[#f1fbfd]/60 border border-[#d1f0f4] text-[9px] text-[#1e293b] leading-relaxed whitespace-pre-wrap">
          {clinical.remarks.content}
        </div>
      </div>
    );
  };

  // Systemic exam findings (if specific systems are not filled, default to standard normal clinical findings)
  const v = clinical.vitalsAndExam || ({} as any);
  const cvsFinding = v.cvs?.trim() || 'S1, S2 heard, no murmurs';
  const rsFinding = v.rs?.trim() || 'Bilateral vesicular breath sounds (NVBS), clear';
  const paFinding = v.pa?.trim() || 'Soft, non-tender, no organomegaly';
  const cnsFinding = v.cns?.trim() || 'Conscious, oriented, no focal deficit';

  // Working diagnosis
  const diagnoses = [
    ...(clinical.workingDiagnosis?.selected || []),
    clinical.workingDiagnosis?.others,
  ].filter(Boolean);

  // Selected general advice items
  const selectedGeneralAdvice = (advice.generalAdvice || [])
    .map((id) => BILINGUAL_ADVICE_PRESETS.find((p) => p.id === id))
    .filter(Boolean);

  const selectedRedFlags = (advice.redFlags || [])
    .map((id) => BILINGUAL_ADVICE_PRESETS.find((p) => p.id === id))
    .filter(Boolean);

  // Clean doctor physical signature & credentials block with orphan prevention
  const renderDoctorSignature = () => (
    <div
      className="pt-2 pb-1 a4-signature-block"
      style={{ breakInside: 'avoid', pageBreakInside: 'avoid', breakBefore: 'avoid', pageBreakBefore: 'avoid' }}
    >
      <div className="flex justify-end">
        <div className="w-56 text-right">
          <div className="h-5"></div>
          <div className="border-t border-slate-400 w-48 ml-auto mb-2"></div>
          <div className="text-[11px] font-bold text-[#1e293b] leading-tight">
            {docName}
          </div>
          <div className="text-[9px] text-[#64748b] leading-tight pt-0.5">
            {doctorHeader.qualifications || 'MBBS, MD'}
          </div>
          {hasRegNo && (
            <div className="text-[8.5px] text-[#013c44] font-medium leading-tight pt-0.5">
              Reg. No: {doctorHeader.registrationNumber}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="a4-document-root bg-white text-[#1e293b] text-left mx-auto select-text shadow-sm flex flex-col justify-between"
      style={{
        width: '210mm',
        minHeight: '297mm',
        padding: '7mm 10mm 5mm 10mm',
        boxSizing: 'border-box',
        fontFamily: "'Plus Jakarta Sans', 'Inter', 'Noto Sans Devanagari', -apple-system, sans-serif",
        lineHeight: 1.35,
        color: '#1e293b',
        backgroundColor: '#ffffff',
      }}
    >
      {/* ========================================================
          MAIN BODY CONTAINER
          ======================================================== */}
      <div className="flex flex-col space-y-2.5">
        {/* ========================================================
            1. HEADER (Left: Clinic/Doctor Info, Right: Title/Date)
            ======================================================== */}
        <div className="flex justify-between items-start pb-2 border-b border-[#013c44]/20 a4-avoid-break-inside a4-clinic-header" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
          {/* Left Header */}
          <div className="flex-1 pr-4 max-w-[138mm] flex flex-col gap-0.5">
            <div className="text-[15px] font-bold tracking-tight text-[#013c44] leading-snug">
              {doctorHeader.clinicName || 'OPD CLINICAL CARE'}
            </div>
            <div className="text-[12px] font-bold text-[#1e293b] leading-snug">
              {docName}
            </div>
            <div className="text-[9.5px] text-[#64748b] font-medium leading-snug">
              {doctorHeader.qualifications || 'MBBS, MD'}
            </div>
            {hasRegNo && (
              <div className="text-[9px] font-semibold text-[#013c44] leading-snug">
                Reg. No: {doctorHeader.registrationNumber}
              </div>
            )}
            {doctorHeader.clinicAddress && (
              <div className="text-[9px] text-[#64748b] leading-normal pt-0.5">
                {doctorHeader.clinicAddress}
              </div>
            )}
            {(doctorHeader.contactNumber || doctorHeader.opdTimings) && (
              <div className="text-[8.5px] text-[#64748b] leading-normal flex flex-wrap items-center gap-x-2 pt-0.5">
                {doctorHeader.contactNumber && (
                  <span className="whitespace-nowrap">Ph: {doctorHeader.contactNumber}</span>
                )}
                {doctorHeader.contactNumber && doctorHeader.opdTimings && (
                  <span>•</span>
                )}
                {doctorHeader.opdTimings && (
                  <span className="whitespace-nowrap">OPD: {doctorHeader.opdTimings}</span>
                )}
              </div>
            )}
          </div>

          {/* Right Header: Document Title & Single Consultation Date and Time */}
          <div className="text-right flex flex-col gap-0.5 shrink-0">
            <div className="text-[12px] font-bold text-[#013c44] tracking-wider uppercase mb-0.5">
              {documentTitle}
            </div>
            <div className="text-[9.5px] text-[#64748b] font-medium leading-tight">
              Consultation Date: <span className="font-bold text-[#1e293b]">{consultationDate}</span>
            </div>
            <div className="text-[9.5px] text-[#64748b] font-medium leading-tight">
              Consultation Time: <span className="font-bold text-[#1e293b]">{consultationTime}</span>
            </div>
          </div>
        </div>

        {/* ========================================================
            2. PATIENT PARTICULARS STRIP (Airy 2-row grid, no overlap)
            ======================================================== */}
        <div
          className="my-1 rounded-lg border border-[#d1f0f4] p-2.5 text-[9.5px] w-full box-border a4-avoid-break-inside a4-patient-banner"
          style={{ backgroundColor: '#f1fbfd', height: 'auto', minHeight: 'auto', breakInside: 'avoid', pageBreakInside: 'avoid' }}
        >
          {/* Row 1: Patient Name, UHID, Age/Sex/LMP, Visit Type */}
          <div className="grid grid-cols-[1.3fr_0.9fr_1.3fr_1fr] gap-x-3 items-center w-full">
            <div className="flex flex-col justify-center min-w-0">
              <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider leading-normal mb-0.5 whitespace-nowrap">
                PATIENT NAME
              </span>
              <span className="text-[10.5px] font-bold text-[#013c44] tracking-wide truncate leading-normal">
                {patient.fullName ? patient.fullName.toUpperCase() : 'ANONYMOUS'}
              </span>
            </div>

            <div className="flex flex-col justify-center min-w-0">
              <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider leading-normal mb-0.5 whitespace-nowrap">
                UHID
              </span>
              <span className="text-[10px] font-mono font-bold text-[#013c44] leading-normal truncate">
                {patient.uhid || '—'}
              </span>
            </div>

            <div className="flex flex-col justify-center min-w-0">
              <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider leading-normal mb-0.5 whitespace-nowrap">
                {patient.sex === 'Female' && patient.lmp ? 'AGE / SEX / LMP' : 'AGE / SEX'}
              </span>
              <div className="text-[10px] font-semibold text-[#1e293b] leading-normal flex items-center gap-1.5 flex-wrap">
                <span className="whitespace-nowrap font-bold text-[#013c44]">{exactAgeDisplay}</span>
                <span>/</span>
                <span className="whitespace-nowrap">{patient.sex || '—'}</span>
                {patient.sex === 'Female' && patient.lmp && (
                  <span className="text-[8.5px] font-bold text-[#013c44] bg-[#d1f0f4] px-1.5 py-0.2 rounded whitespace-nowrap">
                    LMP: {patient.lmp}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-center items-end text-right min-w-0">
              <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider leading-normal mb-0.5 whitespace-nowrap">
                VISIT TYPE
              </span>
              <span className="inline-flex items-center justify-center px-2 py-0.5 rounded text-[8.5px] font-bold bg-[#013c44] text-white leading-normal whitespace-nowrap">
                {patient.visitType || 'New'}
              </span>
            </div>
          </div>

          {/* Hairline Divider between Row 1 and Row 2 */}
          <div className="border-t border-[#d1f0f4]/80 my-2"></div>

          {/* Row 2: Phone, Occupation, Address, Allergies (aligned with Row 1) */}
          <div className="grid grid-cols-[1.3fr_0.9fr_1.3fr_1fr] gap-x-3 items-center w-full">
            <div className="flex flex-col justify-center min-w-0">
              <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider leading-normal mb-0.5 whitespace-nowrap">
                PHONE
              </span>
              <span className="text-[9.5px] font-mono text-[#1e293b] leading-normal truncate">
                {patient.phoneNumber || '—'}
              </span>
            </div>

            <div className="flex flex-col justify-center min-w-0">
              <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider leading-normal mb-0.5 whitespace-nowrap">
                OCCUPATION
              </span>
              <span className="text-[9.5px] text-[#1e293b] truncate leading-normal">
                {patient.occupation || '—'}
              </span>
            </div>

            <div className="flex flex-col justify-center min-w-0">
              <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider leading-normal mb-0.5 whitespace-nowrap">
                ADDRESS
              </span>
              <span className="text-[9.5px] text-[#1e293b] truncate leading-normal">
                {patient.address || '—'}
              </span>
            </div>

            <div className="flex flex-col justify-center items-end text-right min-w-0">
              <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider leading-normal mb-0.5 whitespace-nowrap">
                ALLERGIES
              </span>
              <div className="leading-normal">
                {hasAllergies ? (
                  <span className="text-[9px] font-bold text-[#013c44] inline-flex items-center gap-1 justify-end">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#013c44] shrink-0"></span>
                    <span className="truncate max-w-[130px]">{patient.knownAllergies}</span>
                  </span>
                ) : (
                  <span className="text-[8.5px] text-[#64748b] italic whitespace-nowrap">
                    NKDA (No Known Allergies)
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================
            DOCUMENT BODY: SHEET 1 (OPD VISIT SHEET)
            ======================================================== */}
        {type === 'record' && (
          <div className="space-y-2">
            {/* Obstetric / Antenatal Record (ANC) Block (right above Chief Complaints) */}
            {isPregnant && (
              <div
                className="rounded-lg border border-[#d1f0f4] p-2 text-[9px] a4-avoid-break-inside a4-anc-block"
                style={{ backgroundColor: '#f1fbfd', breakInside: 'avoid', pageBreakInside: 'avoid' }}
              >
                <div className="flex justify-between items-center border-b border-[#013c44]/20 pb-1 mb-1.5 a4-section-heading" style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}>
                  <span className="text-[9.5px] font-bold text-[#013c44] tracking-wider uppercase">
                    OBSTETRIC / ANTENATAL RECORD (ANC)
                  </span>
                  {gestationalAge && (
                    <span className="text-[8.5px] font-bold text-[#013c44] px-2 py-0.5 rounded bg-white border border-[#d1f0f4] shadow-2xs font-mono">
                      POG: {gestationalAge}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  <div className="flex flex-col">
                    <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider mb-0.5">
                      LMP (Last Period)
                    </span>
                    <span className="font-bold text-[#1e293b] text-[9.5px]">
                      {patient.lmp || '—'}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider mb-0.5">
                      LLMP (Previous)
                    </span>
                    <span className="font-semibold text-[#1e293b] text-[9.5px]">
                      {patient.llmp || '—'}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider mb-0.5">
                      EDD (by Naegele)
                    </span>
                    <span className="font-bold text-[#013c44] text-[9.5px]">
                      {patient.edd || '—'}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider mb-0.5">
                      SEDD (Scan EDD)
                    </span>
                    <span className="font-semibold text-[#1e293b] text-[9.5px]">
                      {patient.sedd || '—'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Chief Complaints */}
            {clinical.chiefComplaints.length > 0 && (
              <div className="space-y-1">
                <div className="text-[9.5px] font-bold text-[#013c44] tracking-wider uppercase border-b border-[#013c44]/20 pb-0.5 a4-section-heading" style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}>
                  CHIEF COMPLAINTS
                </div>
                <div className="space-y-1 pt-0.5">
                  {clinical.chiefComplaints.map((c) => {
                    const hopi = clinical.microHopi ? clinical.microHopi[c.name] : undefined;
                    const durOnset = [
                      hopi?.duration ? `${hopi.duration}` : null,
                      hopi?.onsetCourse ? `${hopi.onsetCourse}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ');

                    const factors = [
                      hopi?.aggravating ? `Aggravating: ${hopi.aggravating}` : null,
                      hopi?.relieving ? `Relieving: ${hopi.relieving}` : null,
                    ]
                      .filter(Boolean)
                      .join(' | ');

                    return (
                      <div
                        key={c.id}
                        className="py-1 px-2.5 rounded bg-[#f1fbfd]/50 border border-[#d1f0f4]/50 flex flex-col gap-0.5 a4-avoid-break-inside a4-complaint-item"
                        style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
                      >
                        <div className="flex justify-between items-center gap-2">
                          <span className="flex-1 min-w-0 font-bold text-[#1e293b] text-[9.5px] uppercase tracking-wide leading-snug whitespace-normal break-normal">
                            {c.name}
                          </span>
                          {durOnset && (
                            <span className="shrink-0 inline-flex items-center justify-center px-2 py-0.5 rounded bg-white border border-[#d1f0f4] text-[#013c44] text-[8.5px] font-semibold leading-none shadow-2xs whitespace-nowrap">
                              {durOnset}
                            </span>
                          )}
                        </div>
                        {factors && (
                          <div className="text-[8.5px] text-[#64748b] leading-snug">
                            {factors}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {clinical.remarks?.placement === 'after_complaints' && renderRemarksBlock()}

            {/* Pertinent Clinical History (Deduplicated & Vertically Arranged) */}
            {(positiveHistoryList.length > 0 || negativeHistoryList.length > 0) && (
              <div className="space-y-1 a4-avoid-break-inside" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                <div className="text-[9.5px] font-bold text-[#013c44] tracking-wider uppercase border-b border-[#013c44]/20 pb-0.5 a4-section-heading" style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}>
                  PERTINENT CLINICAL HISTORY
                </div>
                <div className="text-[9px] text-[#1e293b] space-y-1 pt-0.5">
                  {positiveHistoryList.length > 0 && (
                    <div className="space-y-0.5">
                      {positiveHistoryList.map((item, idx) => (
                        <div key={`pos-${idx}`} className="flex items-start gap-1 leading-snug w-full">
                          <span className="text-[#4ba09f] font-bold leading-none mt-0.5 shrink-0 select-none">•</span>
                          <div className="flex-1 min-w-0">
                            <span className="font-semibold text-[#013c44]">History of </span>
                            <span className="text-[#1e293b]">{item}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {negativeHistoryList.length > 0 && (
                    <div className="space-y-0.5">
                      {negativeHistoryList.map((item, idx) => (
                        <div key={`neg-${idx}`} className="flex items-start gap-1 leading-snug w-full">
                          <span className="text-[#64748b] font-bold leading-none mt-0.5 shrink-0 select-none">•</span>
                          <div className="flex-1 min-w-0">
                            <span className="font-semibold text-[#64748b]">No history of </span>
                            <span className="text-[#1e293b]">{item}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Past Medical & Family History */}
            {(clinical.pastHistory?.selected?.length > 0 ||
              clinical.pastHistory?.others ||
              clinical.familyHistory?.selected?.length > 0 ||
              clinical.familyHistory?.others) && (
              <div className="space-y-0.5 a4-avoid-break-inside" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                <div className="text-[9.5px] font-bold text-[#013c44] tracking-wider uppercase border-b border-[#013c44]/20 pb-0.5 a4-section-heading" style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}>
                  PAST MEDICAL & FAMILY HISTORY
                </div>
                <div className="text-[9px] text-[#1e293b] space-y-0.5 pt-0.5">
                  {(clinical.pastHistory?.selected?.length > 0 || clinical.pastHistory?.others) && (
                    <div className="leading-snug">
                      <span className="font-bold text-[#013c44]">Past Illnesses: </span>
                      <span>
                        {[...(clinical.pastHistory.selected || []), clinical.pastHistory.others]
                          .filter(Boolean)
                          .join(', ')}
                      </span>
                    </div>
                  )}
                  {(clinical.familyHistory?.selected?.length > 0 || clinical.familyHistory?.others) && (
                    <div className="leading-snug">
                      <span className="font-bold text-[#64748b]">Family History: </span>
                      <span>
                        {[...(clinical.familyHistory.selected || []), clinical.familyHistory.others]
                          .filter(Boolean)
                          .join(', ')}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {clinical.remarks?.placement === 'after_history' && renderRemarksBlock()}

            {/* Vitals & Physical Examination */}
            <div className="space-y-1 a4-avoid-break-inside a4-vitals-block" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
              <div className="text-[9.5px] font-bold text-[#013c44] tracking-wider uppercase border-b border-[#013c44]/20 pb-0.5 a4-section-heading" style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}>
                VITALS & PHYSICAL EXAMINATION
              </div>
              {/* Vitals capsules with whitespace-nowrap and clean spacing */}
              <div className="flex flex-wrap gap-1.5 text-[9px] pt-0.5 items-center">
                {v.bp && (
                  <div className="inline-flex items-center px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b] whitespace-nowrap leading-normal">
                    <span className="font-bold text-[#64748b] mr-1">BP:</span>
                    <span>{v.bp} mmHg</span>
                  </div>
                )}
                {v.pulse && (
                  <div className="inline-flex items-center px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b] whitespace-nowrap leading-normal">
                    <span className="font-bold text-[#64748b] mr-1">Pulse:</span>
                    <span>{v.pulse} /min</span>
                  </div>
                )}
                {v.temp && (
                  <div className="inline-flex items-center px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b] whitespace-nowrap leading-normal">
                    <span className="font-bold text-[#64748b] mr-1">Temp:</span>
                    <span>{v.temp} {v.tempUnit || '°F'}</span>
                  </div>
                )}
                {v.spo2 && (
                  <div className="inline-flex items-center px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b] whitespace-nowrap leading-normal">
                    <span className="font-bold text-[#64748b] mr-1">SpO2:</span>
                    <span>{v.spo2}%</span>
                  </div>
                )}
                {v.rr && (
                  <div className="inline-flex items-center px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b] whitespace-nowrap leading-normal">
                    <span className="font-bold text-[#64748b] mr-1">RR:</span>
                    <span>{v.rr} /min</span>
                  </div>
                )}
                {v.height && (
                  <div className="inline-flex items-center px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b] whitespace-nowrap leading-normal">
                    <span className="font-bold text-[#64748b] mr-1">Height:</span>
                    <span>{v.height} cm</span>
                  </div>
                )}
                {v.weight && (
                  <div className="inline-flex items-center px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b] whitespace-nowrap leading-normal">
                    <span className="font-bold text-[#64748b] mr-1">Weight:</span>
                    <span>{v.weight} kg</span>
                  </div>
                )}
                {v.bmi && (
                  <div className="inline-flex items-center px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#013c44] font-bold whitespace-nowrap leading-normal">
                    <span className="font-bold text-[#64748b] mr-1">BMI:</span>
                    <span>{v.bmi} kg/m²</span>
                  </div>
                )}
              </div>

              {/* Systemic Examination Findings (Structured 2-row layout to eliminate vertical overlapping) */}
              <div className="pt-1.5 border-t border-[#013c44]/10">
                <div className="text-[8px] font-bold text-[#64748b] uppercase tracking-wider mb-1">
                  Systemic Examination:
                </div>
                <div className="space-y-1 text-[9px] text-[#1e293b]">
                  <div className="grid grid-cols-2 gap-x-6 items-start">
                    <div className="leading-snug">
                      <span className="font-bold text-[#013c44] mr-1">CVS:</span>
                      <span>{cvsFinding}</span>
                    </div>
                    <div className="leading-snug">
                      <span className="font-bold text-[#013c44] mr-1">RS:</span>
                      <span>{rsFinding}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-x-6 items-start">
                    <div className="leading-snug">
                      <span className="font-bold text-[#013c44] mr-1">P/A:</span>
                      <span>{paFinding}</span>
                    </div>
                    <div className="leading-snug">
                      <span className="font-bold text-[#013c44] mr-1">CNS:</span>
                      <span>{cnsFinding}</span>
                    </div>
                  </div>
                </div>
                {v.examOthers && (
                  <div className="text-[8.5px] text-[#1e293b] pt-1 leading-normal">
                    <span className="font-bold text-[#013c44] mr-1">General / Other:</span>
                    <span>{v.examOthers}</span>
                  </div>
                )}
              </div>
            </div>

            {clinical.remarks?.placement === 'after_vitals' && renderRemarksBlock()}

            {/* Provisional / Working Diagnosis */}
            {diagnoses.length > 0 && (
              <div className="space-y-0.5 a4-avoid-break-inside a4-diagnosis-block" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                <div className="text-[9.5px] font-bold text-[#013c44] tracking-wider uppercase border-b border-[#013c44]/20 pb-0.5 a4-section-heading" style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}>
                  PROVISIONAL / WORKING DIAGNOSIS
                </div>
                <div className="text-[10.5px] font-bold text-[#013c44] pt-0.5 leading-snug">
                  {diagnoses.join('; ')}
                </div>
              </div>
            )}

            {clinical.remarks?.placement === 'after_diagnosis' && renderRemarksBlock()}

            {/* Prescribed Medications Table (Rx) */}
            {medications.length > 0 && (
              <div className="space-y-1">
                <div className="text-[9.5px] font-bold text-[#013c44] tracking-wider uppercase border-b border-[#013c44]/20 pb-0.5 a4-section-heading" style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}>
                  PRESCRIBED MEDICATIONS (RX)
                </div>
                <div className="border border-slate-200 rounded-md overflow-hidden">
                  <table className="w-full text-left text-[9px] table-fixed">
                    <thead className="bg-[#f1fbfd] text-[#013c44] font-bold border-b border-[#d1f0f4]" style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}>
                      <tr>
                        <th className="w-[36%] p-1.5 align-middle text-left font-bold">Generic Medicine</th>
                        <th className="w-[16%] p-1.5 align-middle text-left font-bold">Form & Strength</th>
                        <th className="w-[28%] p-1.5 align-middle text-left font-bold">Freq & Timing</th>
                        <th className="w-[10%] p-1.5 align-middle text-center font-bold whitespace-nowrap">Duration</th>
                        <th className="w-[10%] p-1.5 align-middle text-center font-bold whitespace-nowrap">Total Qty</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {medications.map((m) => {
                        const hinTiming = rt(`timing:${m.timing}`, TIMING_TRANSLATIONS[m.timing]);
                        return (
                          <tr key={m.id} className="hover:bg-slate-50/50 a4-avoid-break-inside a4-medication-row" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                            <td className="w-[36%] p-1.5 align-middle text-left">
                              <div className="font-bold text-[#1e293b] text-[9.5px] uppercase tracking-wide leading-snug">
                                {m.genericName}
                              </div>
                              {m.brandName && (
                                <div className="text-[8.5px] text-[#1e293b] font-bold leading-tight pt-0.5">
                                  Brand: <span className="uppercase font-bold tracking-wide">{m.brandName.toUpperCase()}</span>
                                </div>
                              )}
                            </td>
                            <td className="w-[16%] p-1.5 align-middle text-left">
                              <span className="font-semibold text-[9px]">{m.dosageForm || '—'}</span>
                              {m.strength && (
                                <span className="font-mono text-[#64748b] text-[8.5px]"> {m.strength}</span>
                              )}
                            </td>
                            <td className="w-[28%] p-1.5 align-middle text-left">
                              <div className="font-mono font-bold text-[#013c44] text-[9.5px] leading-tight">
                                {m.frequency}
                              </div>
                              <div className="text-[#1e293b] text-[8.5px] leading-tight pt-0.5">
                                {m.timing}
                              </div>
                              {isBilingual && hinTiming && (
                                <div className="text-[#013c44] text-[8px] font-devanagari leading-tight pt-0.5">
                                  ({hinTiming})
                                </div>
                              )}
                            </td>
                            <td className="w-[10%] p-1.5 align-middle text-center font-medium text-[#1e293b] text-[9px] whitespace-nowrap">
                              {m.duration}
                            </td>
                            <td className="w-[10%] p-1.5 align-middle text-center font-mono font-bold text-[#013c44] text-[9px] whitespace-nowrap">
                              {m.totalQuantity}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {clinical.remarks?.placement === 'after_medications' && renderRemarksBlock()}

            {/* Grouped Lab Orders */}
            {labOrders.length > 0 && (
              <div className="space-y-1">
                <div className="text-[9.5px] font-bold text-[#013c44] tracking-wider uppercase border-b border-[#013c44]/20 pb-0.5 a4-section-heading" style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}>
                  ORDERED INVESTIGATIONS ({labOrders.length})
                </div>
                <div className="grid grid-cols-3 gap-2 text-[9px] pt-0.5 items-start">
                  {depts.map((d) => {
                    const tests = labOrders.filter((o) => o.department === d);
                    if (tests.length === 0) return null;
                    return (
                      <div
                        key={d}
                        className="rounded-md border border-[#d1f0f4] bg-[#f1fbfd]/50 p-2 flex flex-col h-auto a4-lab-card"
                        style={{ height: 'auto', minHeight: 'auto' }}
                      >
                        <div
                          className="font-bold text-[#013c44] uppercase text-[8.5px] border-b border-[#d1f0f4] pb-1 mb-1 tracking-wider truncate a4-section-heading"
                          style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}
                        >
                          {d}
                        </div>
                        <div className="space-y-1 flex-1 h-auto" style={{ height: 'auto' }}>
                          {tests.map((t) => (
                            <div
                              key={t.id}
                              className="text-[#1e293b] flex items-start gap-1 leading-snug a4-avoid-break-inside"
                              style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
                            >
                              <span className="text-[#4ba09f] font-bold leading-none mt-0.5 shrink-0 select-none">•</span>
                              <span className="flex-1 min-w-0 break-words font-medium">{t.testName}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {clinical.remarks?.placement === 'after_labs' && renderRemarksBlock()}

            {/* ========================================================
                CLOSING SECTION: ADVICE / FOLLOW-UP / REMARKS + SIGNATURE
                Unified closing wrapper to strictly prevent orphan signatures
                ======================================================== */}
            <div
              className="mt-4 pt-1 a4-closing-wrapper a4-avoid-break-inside space-y-3"
              style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
            >
              {(selectedGeneralAdvice.length > 0 ||
                selectedRedFlags.length > 0 ||
                advice.customAdvice ||
                advice.customRedFlags ||
                advice.followUp) ? (
                <div className="space-y-1 a4-advice-block">
                  <div className="text-[9.5px] font-bold text-[#013c44] tracking-wider uppercase border-b border-[#013c44]/20 pb-0.5 a4-section-heading" style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}>
                    ADVICE & FOLLOW-UP INSTRUCTIONS
                  </div>
                  <div className="space-y-1 pt-0.5 text-[9px]">
                    {/* General Advice */}
                    {selectedGeneralAdvice.map((item) => (
                      <div key={item!.id} className="leading-snug a4-avoid-break-inside" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                        <div className="text-[#1e293b] flex items-start gap-1.5">
                          <span className="text-[#4ba09f] font-bold mt-0.5 shrink-0 select-none">•</span>
                          <div className="flex-1 min-w-0">
                            <div>{item!.english}</div>
                            {isBilingual && rt(item!.id, item!.hindi) && (
                              <div dir="auto" className="text-[#013c44] text-[8.5px] font-devanagari pt-0.5 leading-normal">
                                {rt(item!.id, item!.hindi)}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Red Flags */}
                    {selectedRedFlags.map((item) => (
                      <div key={item!.id} className="leading-snug">
                        <div className="text-[#013c44] font-semibold flex items-start gap-1.5">
                          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#013c44] mt-1 shrink-0"></span>
                          <div className="flex-1 min-w-0">
                            <div>{item!.english}</div>
                            {isBilingual && rt(item!.id, item!.hindi) && (
                              <div dir="auto" className="text-[#013c44] text-[8.5px] font-devanagari pt-0.5 font-normal leading-normal">
                                {rt(item!.id, item!.hindi)}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Custom Advice */}
                    {advice.customAdvice && (
                      <div className="text-[#1e293b] flex items-start gap-1.5 leading-snug a4-avoid-break-inside" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                        <span className="text-[#4ba09f] font-bold mt-0.5 shrink-0 select-none">•</span>
                        <div className="flex-1 min-w-0">{advice.customAdvice}</div>
                      </div>
                    )}

                    {/* Custom Red Flags */}
                    {advice.customRedFlags && (
                      <div className="text-[#013c44] font-semibold flex items-start gap-1.5 leading-snug a4-avoid-break-inside" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#013c44] mt-1 shrink-0"></span>
                        <div className="flex-1 min-w-0">{advice.customRedFlags}</div>
                      </div>
                    )}

                    {/* Follow-up Note */}
                    {advice.followUp && (
                      <div
                        className="p-1.5 rounded border border-[#d1f0f4] bg-[#f1fbfd]/70 text-[9px] flex items-center gap-1.5 mt-1 a4-avoid-break-inside a4-review-callout"
                        style={{ height: 'auto', minHeight: 'auto', breakInside: 'avoid', pageBreakInside: 'avoid' }}
                      >
                        <span className="font-bold text-[#013c44] uppercase tracking-wider text-[8px] whitespace-nowrap shrink-0">
                          Review / Follow-Up:
                        </span>
                        <span className="font-semibold text-[#1e293b] whitespace-nowrap">
                          {advice.followUp}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-1.5 rounded border border-[#d1f0f4] bg-[#f1fbfd]/70 text-[9px] flex items-center gap-1.5">
                  <span className="font-bold text-[#013c44] uppercase tracking-wider text-[8px] whitespace-nowrap shrink-0">
                    Review / Follow-Up:
                  </span>
                  <span className="font-medium text-[#1e293b]">
                    Review SOS if symptoms persist or worsen
                  </span>
                </div>
              )}

              {clinical.remarks?.placement === 'after_advice' && renderRemarksBlock()}

              {renderDoctorSignature()}
            </div>
          </div>
        )}

        {/* ========================================================
            DOCUMENT BODY: SHEET 2 (PRESCRIPTION SLIP)
            ======================================================== */}
        {type === 'prescription' && (
          <div className="space-y-2.5">
            {/* Working Diagnosis if present */}
            {diagnoses.length > 0 && (
              <div className="space-y-0.5 a4-avoid-break-inside" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                <div className="text-[9px] font-bold text-[#64748b] uppercase tracking-wider a4-section-heading" style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}>
                  Diagnosis / Indication:
                </div>
                <div className="text-[10.5px] font-bold text-[#013c44]">
                  {diagnoses.join('; ')}
                </div>
              </div>
            )}

            {/* Prescribed Medications Table */}
            <div className="space-y-1">
              <div className="flex justify-between items-center border-b border-[#013c44]/20 pb-0.5 a4-section-heading" style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}>
                <span className="text-[9.5px] font-bold text-[#013c44] uppercase tracking-wider">
                  Medications to Dispense (Rx)
                </span>
                <span className="text-[8px] text-[#64748b]">
                  Generic names in CAPITALS per Indian NMC standard
                </span>
              </div>

              <div className="border border-slate-200 rounded-md overflow-hidden">
                <table className="w-full text-left text-[9px] table-fixed">
                  <thead className="bg-[#f1fbfd] text-[#013c44] font-bold border-b border-[#d1f0f4]">
                    <tr>
                      <th className="w-[36%] p-1.5 align-middle text-left font-bold">Generic Drug Name</th>
                      <th className="w-[16%] p-1.5 align-middle text-left font-bold">Dosage Form</th>
                      <th className="w-[28%] p-1.5 align-middle text-left font-bold">Frequency & Timing</th>
                      <th className="w-[10%] p-1.5 align-middle text-center font-bold">Duration</th>
                      <th className="w-[10%] p-1.5 align-middle text-center font-bold">Total Dispense</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {medications.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-5 text-center text-slate-400 text-xs">
                          No medications prescribed.
                        </td>
                      </tr>
                    ) : (
                      medications.map((m) => {
                        const hinTiming = rt(`timing:${m.timing}`, TIMING_TRANSLATIONS[m.timing]);
                        return (
                          <tr key={m.id} className="hover:bg-slate-50/50 a4-avoid-break-inside a4-medication-row" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                            <td className="w-[36%] p-1.5 align-middle text-left">
                              <div className="font-bold text-[#1e293b] text-[9.5px] tracking-wide uppercase leading-snug">
                                {m.genericName}
                              </div>
                              {m.brandName && (
                                <div className="text-[8.5px] text-[#1e293b] font-bold leading-tight pt-0.5">
                                  Brand: <span className="uppercase font-bold tracking-wide">{m.brandName.toUpperCase()}</span>
                                </div>
                              )}
                            </td>
                            <td className="w-[16%] p-1.5 align-middle text-left">
                              <span className="font-semibold text-[#1e293b]">{m.dosageForm || '—'}</span>
                              {m.strength && (
                                <span className="font-mono text-[#64748b] text-[8.5px]"> {m.strength}</span>
                              )}
                            </td>
                            <td className="w-[28%] p-1.5 align-middle text-left">
                              <div className="font-mono font-bold text-[#013c44] text-[9.5px] leading-tight">
                                {m.frequency}
                              </div>
                              <div className="text-[#1e293b] text-[8.5px] leading-tight pt-0.5">{m.timing}</div>
                              {isBilingual && hinTiming && (
                                <div className="text-[#013c44] text-[8px] font-devanagari leading-tight pt-0.5">
                                  ({hinTiming})
                                </div>
                              )}
                            </td>
                            <td className="w-[10%] p-1.5 align-middle font-medium text-[#1e293b] text-center text-[9px]">
                              {m.duration}
                            </td>
                            <td className="w-[10%] p-1.5 align-middle font-mono font-bold text-[#013c44] text-center text-[9px]">
                              {m.totalQuantity}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ========================================================
                CLOSING SECTION: PATIENT ADVICE & SIGNATURE
                Unified closing wrapper to strictly prevent orphan signatures
                ======================================================== */}
            <div
              className="mt-4 pt-1 a4-closing-wrapper a4-avoid-break-inside space-y-3"
              style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
            >
              {(selectedGeneralAdvice.length > 0 ||
                selectedRedFlags.length > 0 ||
                advice.customAdvice ||
                advice.followUp) ? (
                <div className="space-y-1 a4-advice-block">
                  <div className="text-[9.5px] font-bold text-[#013c44] uppercase tracking-wider border-b border-[#013c44]/20 pb-0.5 a4-section-heading" style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}>
                    Instructions & Emergency Precautions
                  </div>
                  <div className="space-y-1 pt-0.5 text-[9px]">
                    {selectedGeneralAdvice.map((item) => (
                      <div key={item!.id} className="leading-snug">
                        <div className="text-[#1e293b] flex items-start gap-1.5">
                          <span className="text-[#4ba09f] font-bold mt-0.5 shrink-0 select-none">•</span>
                          <div className="flex-1 min-w-0">
                            <div>{item!.english}</div>
                            {isBilingual && rt(item!.id, item!.hindi) && (
                              <div dir="auto" className="text-[#013c44] text-[8.5px] font-devanagari pt-0.5 leading-normal">
                                {rt(item!.id, item!.hindi)}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}

                    {selectedRedFlags.map((item) => (
                      <div key={item!.id} className="leading-snug">
                        <div className="text-[#013c44] font-semibold flex items-start gap-1.5">
                          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#013c44] mt-1 shrink-0"></span>
                          <div className="flex-1 min-w-0">
                            <div>{item!.english}</div>
                            {isBilingual && rt(item!.id, item!.hindi) && (
                              <div dir="auto" className="text-[#013c44] text-[8.5px] font-devanagari pt-0.5 font-normal leading-normal">
                                {rt(item!.id, item!.hindi)}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}

                    {advice.customAdvice && (
                      <div className="text-[#1e293b] flex items-start gap-1.5 leading-snug">
                        <span className="text-[#4ba09f] font-bold mt-0.5 shrink-0 select-none">•</span>
                        <div className="flex-1 min-w-0">{advice.customAdvice}</div>
                      </div>
                    )}

                    {advice.customRedFlags && (
                      <div className="text-[#013c44] font-semibold flex items-start gap-1.5 leading-snug">
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#013c44] mt-1 shrink-0"></span>
                        <div className="flex-1 min-w-0">{advice.customRedFlags}</div>
                      </div>
                    )}

                    {advice.followUp && (
                      <div
                        className="p-1.5 rounded border border-[#d1f0f4] bg-[#f1fbfd]/70 text-[9px] flex items-center gap-1.5 mt-1"
                        style={{ height: 'auto', minHeight: 'auto' }}
                      >
                        <span className="font-bold text-[#013c44] uppercase tracking-wider text-[8px] whitespace-nowrap shrink-0">
                          Review / Follow-Up:
                        </span>
                        <span className="font-semibold text-[#1e293b] whitespace-nowrap">
                          {advice.followUp}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-1.5 rounded border border-[#d1f0f4] bg-[#f1fbfd]/70 text-[9px] flex items-center gap-1.5">
                  <span className="font-bold text-[#013c44] uppercase tracking-wider text-[8px] whitespace-nowrap shrink-0">
                    Review / Follow-Up:
                  </span>
                  <span className="font-medium text-[#1e293b]">
                    Review SOS if symptoms persist or worsen
                  </span>
                </div>
              )}

              {renderDoctorSignature()}
            </div>
          </div>
        )}

        {/* ========================================================
            DOCUMENT BODY: SHEET 3 (LAB ORDERS)
            ======================================================== */}
        {type === 'labs' && (
          <div className="space-y-2.5">
            {diagnoses.length > 0 && (
              <div className="space-y-0.5 a4-avoid-break-inside" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                <div className="text-[9px] font-bold text-[#64748b] uppercase tracking-wider a4-section-heading" style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}>
                  Clinical Indication / Diagnosis:
                </div>
                <div className="text-[10.5px] font-bold text-[#013c44]">
                  {diagnoses.join('; ')}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-[9.5px] font-bold text-[#013c44] uppercase tracking-wider border-b border-[#013c44]/20 pb-0.5 a4-section-heading" style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}>
                Investigations Requisitioned ({labOrders.length})
              </div>

              {depts.map((dept) => {
                const tests = labOrders.filter((o) => o.department === dept);
                if (tests.length === 0) return null;

                return (
                  <div key={dept} className="border border-slate-200 rounded-md overflow-hidden a4-lab-card">
                    <div
                      className="bg-[#f1fbfd] px-2.5 py-1 font-bold text-[#013c44] text-[9px] border-b border-[#d1f0f4] uppercase tracking-wider a4-section-heading"
                      style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}
                    >
                      {dept} Department
                    </div>
                    <div className="p-2 grid grid-cols-2 gap-x-6 gap-y-1 text-[9px]">
                      {tests.map((t) => (
                        <div
                          key={t.id}
                          className="flex items-center gap-1.5 text-[#1e293b] a4-avoid-break-inside"
                          style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
                        >
                          <span className="text-[#4ba09f] font-bold">•</span>
                          <span className="font-medium">{t.testName}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}

              {customOrders.length > 0 && (
                <div className="border border-slate-200 rounded-md overflow-hidden a4-lab-card">
                  <div
                    className="bg-[#f1fbfd] px-2.5 py-1 font-bold text-[#013c44] text-[9px] border-b border-[#d1f0f4] uppercase tracking-wider a4-section-heading"
                    style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}
                  >
                    Additional / Other Investigations
                  </div>
                  <div className="p-2 grid grid-cols-2 gap-x-6 gap-y-1 text-[9px]">
                    {customOrders.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center gap-1.5 text-[#1e293b] a4-avoid-break-inside"
                        style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
                      >
                        <span className="text-[#4ba09f] font-bold">•</span>
                        <span className="font-medium">{t.testName}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* ========================================================
                CLOSING SECTION: LAB PREPARATION + SIGNATURE
                Unified closing wrapper to strictly prevent orphan signatures
                ======================================================== */}
            <div
              className="mt-4 pt-1 a4-closing-wrapper a4-avoid-break-inside space-y-3"
              style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
            >
              {activePrereqs.length > 0 ? (
                <div
                  className="p-2 rounded-lg border border-[#d1f0f4] space-y-1"
                  style={{ backgroundColor: '#f1fbfd' }}
                >
                  <div className="text-[9px] font-bold text-[#013c44] uppercase tracking-wider a4-section-heading" style={{ breakAfter: 'avoid', pageBreakAfter: 'avoid' }}>
                    Special Patient Preparation & Sample Collection Instructions:
                  </div>
                  <div className="space-y-1 text-[8.5px]">
                    {activePrereqs.map((prereq, idx) => (
                      <div key={idx} className="leading-snug">
                        <div className="text-[#1e293b] flex items-start gap-1.5">
                          <span className="text-[#4ba09f] font-bold mt-0.5 shrink-0 select-none">•</span>
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold">{prereq.english}</div>
                            {isBilingual && rt(prereq.id, prereq.hindi) && (
                              <div className="text-[#013c44] text-[8px] font-devanagari pt-0.5 leading-normal">
                                {rt(prereq.id, prereq.hindi)}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-2 rounded-lg border border-[#d1f0f4] bg-[#f1fbfd]/60 text-[8.5px] text-[#013c44] flex items-center justify-between">
                  <span className="font-bold uppercase tracking-wider text-[8px] text-[#64748b]">Sample Collection Note:</span>
                  <span className="font-medium">Please present this requisition at the laboratory reception for sample collection</span>
                </div>
              )}

              {renderDoctorSignature()}
            </div>
          </div>
        )}
      </div>



      {/* ========================================================
          DOCUMENT FOOTER & METADATA
          ======================================================== */}
      <div
        className="mt-auto pt-2.5 border-t border-[#013c44]/20 text-center a4-document-footer"
        style={{ breakInside: 'avoid' }}
      >
        <p className="text-[8.5px] font-medium text-[#64748b] tracking-wide">
          Please bring this {type === 'prescription' ? 'prescription slip' : 'OPD visit sheet'} on your follow-up
        </p>
      </div>
    </div>
  );
};
