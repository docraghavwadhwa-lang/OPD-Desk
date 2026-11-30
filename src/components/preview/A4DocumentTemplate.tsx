import React from 'react';
import { DoctorHeader } from '../../types/doctor';
import { PatientDetails } from '../../types/patient';
import { ClinicalWorkflowState } from '../../types/clinical';
import { MedicationItem } from '../../types/prescription';
import { LabOrderItem, LabDepartment } from '../../types/labs';
import { AdviceDetails } from '../../types';
import {
  BILINGUAL_ADVICE_PRESETS,
  TIMING_TRANSLATIONS,
  getActiveLabPrerequisites,
} from '../../data/bilingualAdvice';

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
  const isBilingual = advice.isBilingual;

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

  // Doctor credentials
  const docName = doctorHeader.doctorName
    ? doctorHeader.doctorName.startsWith('Dr')
      ? doctorHeader.doctorName
      : `Dr. ${doctorHeader.doctorName}`
    : 'Dr. Treating Physician';
  const hasRegNo = Boolean(
    doctorHeader.registrationNumber && doctorHeader.registrationNumber.trim() !== ''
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

  // Pertinent History natural sentences
  const pertinentEntries = Object.entries(clinical.pertinentHistory || {});
  const positiveItems = pertinentEntries
    .filter(([_, status]) => status === 'yes')
    .map(([item]) => item);
  const negativeItems = pertinentEntries
    .filter(([_, status]) => status === 'no')
    .map(([item]) => item);

  // Systemic exam findings (only explicitly entered findings appear)
  const v = clinical.vitalsAndExam || ({} as any);
  const examItems = [
    v.cvs ? `CVS: ${v.cvs}` : null,
    v.rs ? `RS: ${v.rs}` : null,
    v.pa ? `P/A: ${v.pa}` : null,
    v.cns ? `CNS: ${v.cns}` : null,
    v.examOthers ? `Other Exam: ${v.examOthers}` : null,
    v.generalExamNotes ? `General Notes: ${v.generalExamNotes}` : null,
  ].filter(Boolean);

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

  return (
    <div
      className="a4-document-root bg-white text-[#1e293b] text-left mx-auto select-text shadow-sm flex flex-col justify-between"
      style={{
        width: '210mm',
        minHeight: '297mm',
        padding: '12mm 14mm 10mm 14mm',
        boxSizing: 'border-box',
        overflowWrap: 'break-word',
        fontFamily: "'Plus Jakarta Sans', 'Inter', 'Noto Sans Devanagari', -apple-system, sans-serif",
        lineHeight: 1.4,
        color: '#1e293b',
        backgroundColor: '#ffffff',
      }}
    >
      {/* ========================================================
          MAIN BODY CONTAINER
          ======================================================== */}
      <div className="flex-1 flex flex-col">
        {/* ========================================================
            1. HEADER (Left: Clinic/Doctor Info, Right: Title/Date)
            ======================================================== */}
        <div className="flex justify-between items-start pb-2.5 border-b border-[#013c44]/20">
          {/* Left Header */}
          <div className="max-w-[125mm] space-y-0.5">
            <div className="text-[16px] font-bold tracking-tight text-[#013c44] leading-tight">
              {doctorHeader.clinicName || 'OPD CLINICAL CARE'}
            </div>
            <div className="text-[12.5px] font-bold text-[#1e293b] leading-tight">
              {docName}
            </div>
            <div className="text-[9.5px] text-[#64748b] font-medium leading-tight">
              {doctorHeader.qualifications || 'MBBS, MD'}
            </div>
            {hasRegNo && (
              <div className="text-[9px] font-semibold text-[#013c44] leading-tight">
                Reg. No: {doctorHeader.registrationNumber}
              </div>
            )}
            <div className="text-[9px] text-[#64748b] pt-0.5 leading-tight">
              {[doctorHeader.clinicAddress, doctorHeader.contactNumber ? `Ph: ${doctorHeader.contactNumber}` : '']
                .filter(Boolean)
                .join(' • ')}
            </div>
            {doctorHeader.opdTimings && (
              <div className="text-[8.5px] text-[#64748b] whitespace-nowrap leading-tight">
                OPD: {doctorHeader.opdTimings}
              </div>
            )}
          </div>

          {/* Right Header: Document Title & Single Consultation Date */}
          <div className="text-right space-y-1">
            <div className="text-[12.5px] font-bold text-[#013c44] tracking-wider uppercase">
              {documentTitle}
            </div>
            <div className="text-[9.5px] text-[#64748b] font-medium">
              Consultation Date: <span className="font-bold text-[#1e293b]">{consultationDate}</span>
            </div>
          </div>
        </div>

        {/* ========================================================
            2. PATIENT PARTICULARS STRIP (Airy 2-row grid, no overlap)
            ======================================================== */}
        <div
          className="my-3 rounded-lg border border-[#d1f0f4] p-3 text-[9.5px]"
          style={{ backgroundColor: '#f1fbfd' }}
        >
          {/* Row 1: Patient Name, UHID, Age/Sex, Visit Type */}
          <div className="grid grid-cols-12 gap-x-6 items-center">
            <div className="col-span-4 flex flex-col justify-center">
              <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider leading-none mb-1">
                PATIENT NAME
              </span>
              <span className="text-[11px] font-bold text-[#013c44] tracking-wide truncate leading-tight">
                {patient.fullName ? patient.fullName.toUpperCase() : 'ANONYMOUS'}
              </span>
            </div>

            <div className="col-span-3 flex flex-col justify-center">
              <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider leading-none mb-1">
                UHID
              </span>
              <span className="text-[10px] font-mono font-bold text-[#013c44] leading-tight">
                {patient.uhid || '—'}
              </span>
            </div>

            <div className="col-span-3 flex flex-col justify-center">
              <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider leading-none mb-1">
                AGE / SEX
              </span>
              <span className="text-[10px] font-semibold text-[#1e293b] leading-tight">
                {patient.age ? `${patient.age} Y` : '—'} / {patient.sex || '—'}
              </span>
            </div>

            <div className="col-span-2 flex flex-col justify-center items-end text-right">
              <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider leading-none mb-1">
                VISIT TYPE
              </span>
              <span className="inline-flex items-center justify-center px-2 py-0.5 rounded text-[8.5px] font-bold bg-[#013c44] text-white leading-none">
                {patient.visitType || 'New'}
              </span>
            </div>
          </div>

          {/* Hairline Divider between Row 1 and Row 2 */}
          <div className="border-t border-[#d1f0f4]/80 my-2"></div>

          {/* Row 2: Phone, Occupation, Address, Allergies */}
          <div className="grid grid-cols-12 gap-x-6 items-center">
            <div className="col-span-3 flex flex-col justify-center">
              <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider leading-none mb-1">
                PHONE
              </span>
              <span className="text-[9.5px] font-mono text-[#1e293b] leading-tight">
                {patient.phoneNumber || '—'}
              </span>
            </div>

            <div className="col-span-3 flex flex-col justify-center">
              <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider leading-none mb-1">
                OCCUPATION
              </span>
              <span className="text-[9.5px] text-[#1e293b] truncate leading-tight">
                {patient.occupation || '—'}
              </span>
            </div>

            <div className="col-span-3 flex flex-col justify-center">
              <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider leading-none mb-1">
                ADDRESS
              </span>
              <span className="text-[9.5px] text-[#1e293b] truncate leading-tight">
                {patient.address || '—'}
              </span>
            </div>

            <div className="col-span-3 flex flex-col justify-center items-end text-right">
              <span className="text-[7.5px] font-bold text-[#64748b] uppercase tracking-wider leading-none mb-1">
                ALLERGIES
              </span>
              <div className="leading-tight">
                {hasAllergies ? (
                  <span className="text-[9px] font-bold text-[#013c44] inline-flex items-center gap-1 justify-end">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#013c44] shrink-0"></span>
                    <span>{patient.knownAllergies}</span>
                  </span>
                ) : (
                  <span className="text-[9px] text-[#64748b] italic">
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
          <div className="space-y-2.5">
            {/* Chief Complaints */}
            {clinical.chiefComplaints.length > 0 && (
              <div className="space-y-1" style={{ breakInside: 'avoid' }}>
                <div className="text-[10px] font-bold text-[#013c44] tracking-wider uppercase border-b border-[#013c44]/20 pb-0.5">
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
                        className="py-1 px-2.5 rounded bg-[#f1fbfd]/50 border-b border-[#d1f0f4]/60"
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-[#1e293b] text-[9.5px] uppercase tracking-wide">
                            {c.name}
                          </span>
                          {durOnset && (
                            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded bg-white border border-[#d1f0f4] text-[#013c44] text-[8.5px] font-semibold leading-none shadow-2xs">
                              {durOnset}
                            </span>
                          )}
                        </div>
                        {factors && (
                          <div className="text-[8.5px] text-[#64748b] pt-0.5">
                            {factors}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pertinent Clinical History */}
            {(positiveItems.length > 0 || negativeItems.length > 0) && (
              <div className="space-y-0.5" style={{ breakInside: 'avoid' }}>
                <div className="text-[10px] font-bold text-[#013c44] tracking-wider uppercase border-b border-[#013c44]/20 pb-0.5">
                  PERTINENT CLINICAL HISTORY
                </div>
                <div className="text-[9px] text-[#1e293b] space-y-0.5 pt-0.5">
                  {positiveItems.length > 0 && (
                    <div>
                      <span className="font-bold text-[#013c44]">History of: </span>
                      <span>{positiveItems.join(', ')}.</span>
                    </div>
                  )}
                  {negativeItems.length > 0 && (
                    <div>
                      <span className="font-bold text-[#64748b]">No history of: </span>
                      <span>{negativeItems.join(', ')}.</span>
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
              <div className="space-y-0.5" style={{ breakInside: 'avoid' }}>
                <div className="text-[10px] font-bold text-[#013c44] tracking-wider uppercase border-b border-[#013c44]/20 pb-0.5">
                  PAST MEDICAL & FAMILY HISTORY
                </div>
                <div className="text-[9px] text-[#1e293b] space-y-0.5 pt-0.5">
                  {(clinical.pastHistory?.selected?.length > 0 || clinical.pastHistory?.others) && (
                    <div>
                      <span className="font-bold text-[#013c44]">Past Illnesses: </span>
                      <span>
                        {[...(clinical.pastHistory.selected || []), clinical.pastHistory.others]
                          .filter(Boolean)
                          .join(', ')}
                      </span>
                    </div>
                  )}
                  {(clinical.familyHistory?.selected?.length > 0 || clinical.familyHistory?.others) && (
                    <div>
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

            {/* Vitals & Physical Examination */}
            <div className="space-y-1" style={{ breakInside: 'avoid' }}>
              <div className="text-[10px] font-bold text-[#013c44] tracking-wider uppercase border-b border-[#013c44]/20 pb-0.5">
                VITALS & PHYSICAL EXAMINATION
              </div>
              {/* Centered inline vitals capsules */}
              <div className="flex flex-wrap gap-1.5 text-[9px] pt-0.5 items-center">
                {v.bp && (
                  <div className="inline-flex items-center justify-center px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b] leading-none">
                    <span className="font-bold text-[#64748b] mr-1">BP:</span> {v.bp} mmHg
                  </div>
                )}
                {v.pulse && (
                  <div className="inline-flex items-center justify-center px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b] leading-none">
                    <span className="font-bold text-[#64748b] mr-1">Pulse:</span> {v.pulse} /min
                  </div>
                )}
                {v.temp && (
                  <div className="inline-flex items-center justify-center px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b] leading-none">
                    <span className="font-bold text-[#64748b] mr-1">Temp:</span> {v.temp} {v.tempUnit || '°F'}
                  </div>
                )}
                {v.spo2 && (
                  <div className="inline-flex items-center justify-center px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b] leading-none">
                    <span className="font-bold text-[#64748b] mr-1">SpO2:</span> {v.spo2}%
                  </div>
                )}
                {v.rr && (
                  <div className="inline-flex items-center justify-center px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b] leading-none">
                    <span className="font-bold text-[#64748b] mr-1">RR:</span> {v.rr} /min
                  </div>
                )}
                {v.height && (
                  <div className="inline-flex items-center justify-center px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b] leading-none">
                    <span className="font-bold text-[#64748b] mr-1">Height:</span> {v.height} cm
                  </div>
                )}
                {v.weight && (
                  <div className="inline-flex items-center justify-center px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b] leading-none">
                    <span className="font-bold text-[#64748b] mr-1">Weight:</span> {v.weight} kg
                  </div>
                )}
                {v.bmi && (
                  <div className="inline-flex items-center justify-center px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#013c44] font-bold leading-none">
                    <span className="font-bold text-[#64748b] mr-1">BMI:</span> {v.bmi} kg/m²
                  </div>
                )}
              </div>

              {/* Explicitly Entered Examination Findings Only */}
              {examItems.length > 0 && (
                <div className="text-[9px] text-[#1e293b] pt-1 grid grid-cols-2 gap-x-4 gap-y-0.5">
                  {examItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-1">
                      <span className="text-[#4ba09f] font-bold">•</span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Provisional / Working Diagnosis */}
            {diagnoses.length > 0 && (
              <div className="space-y-0.5" style={{ breakInside: 'avoid' }}>
                <div className="text-[10px] font-bold text-[#013c44] tracking-wider uppercase border-b border-[#013c44]/20 pb-0.5">
                  PROVISIONAL / WORKING DIAGNOSIS
                </div>
                <div className="text-[11px] font-bold text-[#013c44] pt-0.5 leading-snug">
                  {diagnoses.join('; ')}
                </div>
              </div>
            )}

            {/* Prescribed Medications Table (Rx) */}
            {medications.length > 0 && (
              <div className="space-y-1" style={{ breakInside: 'avoid' }}>
                <div className="text-[10px] font-bold text-[#013c44] tracking-wider uppercase border-b border-[#013c44]/20 pb-0.5">
                  PRESCRIBED MEDICATIONS (RX)
                </div>
                <div className="border border-slate-200 rounded-md overflow-hidden">
                  <table className="w-full text-left text-[9.5px]">
                    <thead className="bg-[#f1fbfd] text-[#013c44] font-bold border-b border-[#d1f0f4]">
                      <tr>
                        <th className="p-2 align-middle text-left font-bold">Generic Medicine</th>
                        <th className="p-2 align-middle text-left font-bold">Form & Strength</th>
                        <th className="p-2 align-middle text-left font-bold">Freq & Timing</th>
                        <th className="p-2 align-middle text-center font-bold">Duration</th>
                        <th className="p-2 align-middle text-center font-bold">Total Qty</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {medications.map((m) => {
                        const hinTiming = TIMING_TRANSLATIONS[m.timing];
                        return (
                          <tr key={m.id} className="hover:bg-slate-50/50">
                            <td className="p-2 align-middle text-left">
                              <div className="font-bold text-[#1e293b] text-[9.5px] uppercase tracking-wide leading-tight">
                                {m.genericName}
                              </div>
                              {m.brandName && (
                                <div className="text-[8px] text-[#64748b] leading-tight pt-0.5">
                                  Brand: {m.brandName}
                                </div>
                              )}
                            </td>
                            <td className="p-2 align-middle text-left">
                              <span className="font-semibold text-[9.5px]">{m.dosageForm}</span>
                              {m.strength && (
                                <span className="font-mono text-[#64748b] text-[9px]"> {m.strength}</span>
                              )}
                            </td>
                            <td className="p-2 align-middle text-left">
                              <div className="font-mono font-bold text-[#013c44] text-[10px] leading-tight">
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
                            <td className="p-2 align-middle text-center font-medium text-[#1e293b] text-[9.5px]">
                              {m.duration}
                            </td>
                            <td className="p-2 align-middle text-center font-mono font-bold text-[#013c44] text-[9.5px]">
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

            {/* Grouped Lab Orders (Without Serial Numbers) */}
            {labOrders.length > 0 && (
              <div className="space-y-1" style={{ breakInside: 'avoid' }}>
                <div className="text-[10px] font-bold text-[#013c44] tracking-wider uppercase border-b border-[#013c44]/20 pb-0.5">
                  ORDERED INVESTIGATIONS ({labOrders.length})
                </div>
                <div className="grid grid-cols-3 gap-2 text-[9px] pt-0.5">
                  {depts.map((d) => {
                    const tests = labOrders.filter((o) => o.department === d);
                    if (tests.length === 0) return null;
                    return (
                      <div key={d} className="rounded border border-slate-200 bg-slate-50/50 overflow-hidden">
                        <div className="font-bold text-[#013c44] uppercase text-[8.5px] bg-[#f1fbfd] px-2 py-1 border-b border-[#d1f0f4]">
                          {d}
                        </div>
                        <div className="p-2 space-y-0.5">
                          {tests.map((t) => (
                            <div key={t.id} className="text-[#1e293b] flex items-center gap-1">
                              <span className="text-[#4ba09f] font-bold">•</span>
                              <span className="truncate">{t.testName}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Advice & Follow-Up (Only shows if selected) */}
            {(selectedGeneralAdvice.length > 0 ||
              selectedRedFlags.length > 0 ||
              advice.customAdvice ||
              advice.customRedFlags ||
              advice.followUp) && (
              <div className="space-y-1" style={{ breakInside: 'avoid' }}>
                <div className="text-[10px] font-bold text-[#013c44] tracking-wider uppercase border-b border-[#013c44]/20 pb-0.5">
                  ADVICE & FOLLOW-UP INSTRUCTIONS
                </div>
                <div className="space-y-1.5 pt-0.5 text-[9px]">
                  {/* General Advice */}
                  {selectedGeneralAdvice.map((item) => (
                    <div key={item!.id} className="leading-snug">
                      <div className="text-[#1e293b] flex items-start gap-1.5">
                        <span className="text-[#4ba09f] font-bold mt-0.5">•</span>
                        <span>{item!.english}</span>
                      </div>
                      {isBilingual && item!.hindi && (
                        <div className="text-[#013c44] text-[8.5px] pl-3.5 font-devanagari pt-0.5">
                          {item!.hindi}
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Red Flags (Clean bullet dot, NO [!] bracket artifact) */}
                  {selectedRedFlags.map((item) => (
                    <div key={item!.id} className="leading-snug">
                      <div className="text-[#013c44] font-semibold flex items-start gap-1.5">
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#013c44] mt-1 shrink-0"></span>
                        <span>{item!.english}</span>
                      </div>
                      {isBilingual && item!.hindi && (
                        <div className="text-[#013c44] text-[8.5px] pl-3 font-devanagari pt-0.5">
                          {item!.hindi}
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Follow-up Note */}
                  {advice.followUp && (
                    <div className="p-2 rounded border border-[#d1f0f4] bg-[#f1fbfd]/70 text-[9px] flex items-center gap-1.5">
                      <span className="font-bold text-[#013c44] uppercase tracking-wider text-[8px] whitespace-nowrap">
                        Review / Follow-Up:
                      </span>
                      <span className="font-semibold text-[#1e293b]">
                        {advice.followUp}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            DOCUMENT BODY: SHEET 2 (PRESCRIPTION SLIP)
            ======================================================== */}
        {type === 'prescription' && (
          <div className="space-y-3">
            {/* Working Diagnosis if present */}
            {diagnoses.length > 0 && (
              <div className="space-y-0.5" style={{ breakInside: 'avoid' }}>
                <div className="text-[9.5px] font-bold text-[#64748b] uppercase tracking-wider">
                  Diagnosis / Indication:
                </div>
                <div className="text-[11px] font-bold text-[#013c44]">
                  {diagnoses.join('; ')}
                </div>
              </div>
            )}

            {/* Prescribed Medications Table */}
            <div className="space-y-1" style={{ breakInside: 'avoid' }}>
              <div className="flex justify-between items-center border-b border-[#013c44]/20 pb-0.5">
                <span className="text-[10px] font-bold text-[#013c44] uppercase tracking-wider">
                  Medications to Dispense (Rx)
                </span>
                <span className="text-[8.5px] text-[#64748b]">
                  Generic names in CAPITALS per Indian NMC standard
                </span>
              </div>

              <div className="border border-slate-200 rounded-md overflow-hidden">
                <table className="w-full text-left text-[9.5px]">
                  <thead className="bg-[#f1fbfd] text-[#013c44] font-bold border-b border-[#d1f0f4]">
                    <tr>
                      <th className="p-2 align-middle text-left font-bold">Generic Drug Name</th>
                      <th className="p-2 align-middle text-left font-bold">Dosage Form</th>
                      <th className="p-2 align-middle text-left font-bold">Frequency & Timing</th>
                      <th className="p-2 align-middle text-center font-bold">Duration</th>
                      <th className="p-2 align-middle text-center font-bold">Total Dispense</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {medications.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-6 text-center text-slate-400 text-xs">
                          No medications prescribed.
                        </td>
                      </tr>
                    ) : (
                      medications.map((m) => {
                        const hinTiming = TIMING_TRANSLATIONS[m.timing];
                        return (
                          <tr key={m.id} className="hover:bg-slate-50/50">
                            <td className="p-2 align-middle text-left">
                              <div className="font-bold text-[#1e293b] text-[10.5px] tracking-wide uppercase leading-tight">
                                {m.genericName}
                              </div>
                              {m.brandName && (
                                <div className="text-[8.5px] text-[#64748b] leading-tight pt-0.5">
                                  Brand: {m.brandName}
                                </div>
                              )}
                            </td>
                            <td className="p-2 align-middle text-left">
                              <span className="font-semibold text-[#1e293b]">{m.dosageForm}</span>
                              {m.strength && (
                                <span className="font-mono text-[#64748b] text-[9px]"> {m.strength}</span>
                              )}
                            </td>
                            <td className="p-2 align-middle text-left">
                              <div className="font-mono font-bold text-[#013c44] text-[10.5px] leading-tight">
                                {m.frequency}
                              </div>
                              <div className="text-[#1e293b] text-[9px] leading-tight pt-0.5">{m.timing}</div>
                              {isBilingual && hinTiming && (
                                <div className="text-[#013c44] text-[8.5px] font-devanagari leading-tight pt-0.5">
                                  ({hinTiming})
                                </div>
                              )}
                            </td>
                            <td className="p-2 align-middle font-medium text-[#1e293b] text-center">
                              {m.duration}
                            </td>
                            <td className="p-2 align-middle font-mono font-bold text-[#013c44] text-center text-[10px]">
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

            {/* Advice & Warning Signs */}
            {(selectedGeneralAdvice.length > 0 ||
              selectedRedFlags.length > 0 ||
              advice.followUp) && (
              <div className="space-y-1" style={{ breakInside: 'avoid' }}>
                <div className="text-[10px] font-bold text-[#013c44] uppercase tracking-wider border-b border-[#013c44]/20 pb-0.5">
                  Instructions & Emergency Precautions
                </div>
                <div className="space-y-1.5 pt-0.5 text-[9px]">
                  {selectedGeneralAdvice.map((item) => (
                    <div key={item!.id} className="leading-snug">
                      <div className="text-[#1e293b] flex items-start gap-1.5">
                        <span className="text-[#4ba09f] font-bold mt-0.5">•</span>
                        <span>{item!.english}</span>
                      </div>
                      {isBilingual && item!.hindi && (
                        <div className="text-[#013c44] text-[8.5px] pl-3.5 font-devanagari pt-0.5">
                          {item!.hindi}
                        </div>
                      )}
                    </div>
                  ))}

                  {selectedRedFlags.map((item) => (
                    <div key={item!.id} className="leading-snug">
                      <div className="text-[#013c44] font-semibold flex items-start gap-1.5">
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#013c44] mt-1 shrink-0"></span>
                        <span>{item!.english}</span>
                      </div>
                      {isBilingual && item!.hindi && (
                        <div className="text-[#013c44] text-[8.5px] pl-3 font-devanagari pt-0.5">
                          {item!.hindi}
                        </div>
                      )}
                    </div>
                  ))}

                  {advice.followUp && (
                    <div className="p-2 rounded border border-[#d1f0f4] bg-[#f1fbfd]/70 text-[9px] flex items-center gap-1.5">
                      <span className="font-bold text-[#013c44] uppercase tracking-wider text-[8px] whitespace-nowrap">
                        Review / Follow-Up:
                      </span>
                      <span className="font-semibold text-[#1e293b]">
                        {advice.followUp}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            DOCUMENT BODY: SHEET 3 (LAB ORDERS)
            ======================================================== */}
        {type === 'labs' && (
          <div className="space-y-3">
            {diagnoses.length > 0 && (
              <div className="space-y-0.5" style={{ breakInside: 'avoid' }}>
                <div className="text-[9.5px] font-bold text-[#64748b] uppercase tracking-wider">
                  Clinical Indication / Diagnosis:
                </div>
                <div className="text-[11px] font-bold text-[#013c44]">
                  {diagnoses.join('; ')}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-[10px] font-bold text-[#013c44] uppercase tracking-wider border-b border-[#013c44]/20 pb-0.5">
                Investigations Requisitioned ({labOrders.length})
              </div>

              {depts.map((dept) => {
                const tests = labOrders.filter((o) => o.department === dept);
                if (tests.length === 0) return null;

                return (
                  <div key={dept} className="border border-slate-200 rounded-md overflow-hidden">
                    <div className="bg-[#f1fbfd] px-3 py-1 font-bold text-[#013c44] text-[9.5px] border-b border-[#d1f0f4] uppercase tracking-wider">
                      {dept} Department
                    </div>
                    <div className="p-2.5 grid grid-cols-2 gap-x-6 gap-y-1 text-[9.5px]">
                      {tests.map((t) => (
                        <div key={t.id} className="flex items-center gap-1.5 text-[#1e293b]">
                          <span className="text-[#4ba09f] font-bold">•</span>
                          <span className="font-medium">{t.testName}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}

              {customOrders.length > 0 && (
                <div className="border border-slate-200 rounded-md overflow-hidden">
                  <div className="bg-[#f1fbfd] px-3 py-1 font-bold text-[#013c44] text-[9.5px] border-b border-[#d1f0f4] uppercase tracking-wider">
                    Additional / Other Investigations
                  </div>
                  <div className="p-2.5 grid grid-cols-2 gap-x-6 gap-y-1 text-[9.5px]">
                    {customOrders.map((t) => (
                      <div key={t.id} className="flex items-center gap-1.5 text-[#1e293b]">
                        <span className="text-[#4ba09f] font-bold">•</span>
                        <span className="font-medium">{t.testName}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Dynamic Test-Specific Patient Pre-Requisites */}
            {activePrereqs.length > 0 && (
              <div
                className="p-2.5 rounded-lg border border-[#d1f0f4] space-y-1.5"
                style={{ backgroundColor: '#f1fbfd', breakInside: 'avoid' }}
              >
                <div className="text-[9.5px] font-bold text-[#013c44] uppercase tracking-wider">
                  Special Patient Preparation & Sample Collection Instructions:
                </div>
                <div className="space-y-1.5 text-[9px]">
                  {activePrereqs.map((prereq, idx) => (
                    <div key={idx} className="leading-snug">
                      <div className="font-semibold text-[#1e293b] flex items-start gap-1.5">
                        <span className="text-[#4ba09f] font-bold">•</span>
                        <span>{prereq.english}</span>
                      </div>
                      {isBilingual && (
                        <div className="text-[#013c44] text-[8.5px] pl-3.5 font-devanagari pt-0.5">
                          {prereq.hindi}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ========================================================
          BOTTOM ANCHORED SECTION: SIGNATURE & CLINIC FOOTER
          ======================================================== */}
      <div className="mt-4 pt-2 space-y-3" style={{ breakInside: 'avoid' }}>
        {/* Doctor Physical Signature */}
        <div className="flex justify-end">
          <div className="w-52 text-right">
            <div className="border-t border-slate-400 w-44 ml-auto mb-1.5"></div>
            <div className="text-[11px] font-bold text-[#1e293b] leading-tight">
              {docName}
            </div>
            <div className="text-[9px] text-[#64748b] leading-tight">
              {doctorHeader.qualifications || 'MBBS, MD'}
            </div>
            {hasRegNo && (
              <div className="text-[8.5px] text-[#013c44] font-medium leading-tight pt-0.5">
                Reg. No: {doctorHeader.registrationNumber}
              </div>
            )}
          </div>
        </div>

        {/* Crisp Minimalist Medical Footer Bar */}
        <div className="pt-2 border-t border-[#013c44]/20 flex justify-between items-center text-[8px] text-[#64748b]">
          <div className="flex items-center gap-1.5 truncate max-w-[130mm]">
            <span className="font-semibold text-[#013c44]">
              {doctorHeader.clinicName || 'OPD Healthcare Clinic'}
            </span>
            {doctorHeader.clinicAddress && (
              <>
                <span>•</span>
                <span className="truncate">{doctorHeader.clinicAddress}</span>
              </>
            )}
            {doctorHeader.contactNumber && (
              <>
                <span>•</span>
                <span className="whitespace-nowrap">Ph: {doctorHeader.contactNumber}</span>
              </>
            )}
          </div>
          <div className="text-right text-[#64748b] italic whitespace-nowrap pl-2">
            * Please bring this document on follow-up visit • Computer generated medical record
          </div>
        </div>
      </div>
    </div>
  );
};
