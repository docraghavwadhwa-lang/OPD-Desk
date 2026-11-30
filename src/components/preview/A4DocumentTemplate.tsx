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

  // Document Title per exact specification:
  // Sheet 1 is named "OPD VISIT SHEET"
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
  const hasRegNo = Boolean(doctorHeader.registrationNumber && doctorHeader.registrationNumber.trim() !== '');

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
  const positiveItems = pertinentEntries.filter(([_, status]) => status === 'yes').map(([item]) => item);
  const negativeItems = pertinentEntries.filter(([_, status]) => status === 'no').map(([item]) => item);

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
      className="a4-document-root bg-white text-[#1e293b] text-left mx-auto select-text shadow-sm"
      style={{
        width: '210mm',
        minHeight: '297mm',
        padding: '14mm 15mm 16mm 15mm',
        boxSizing: 'border-box',
        overflowWrap: 'break-word',
        fontFamily: "'Plus Jakarta Sans', 'Inter', 'Noto Sans Devanagari', -apple-system, sans-serif",
        lineHeight: 1.45,
        color: '#1e293b',
        backgroundColor: '#ffffff',
      }}
    >
      {/* ========================================================
          1. HEADER (Left: Clinic/Doctor Info, Right: Title/Date)
          ======================================================== */}
      <div className="flex justify-between items-start pb-3 border-b border-[#013c44]/20">
        {/* Left Header */}
        <div className="max-w-[125mm] space-y-0.5">
          <div className="text-[17px] font-bold tracking-tight text-[#013c44] leading-tight">
            {doctorHeader.clinicName || 'OPD CLINICAL CARE'}
          </div>
          <div className="text-[13px] font-bold text-[#1e293b] leading-tight">
            {docName}
          </div>
          <div className="text-[10px] text-[#64748b] font-medium">
            {doctorHeader.qualifications || 'MBBS, MD'}
          </div>
          {hasRegNo && (
            <div className="text-[9.5px] font-semibold text-[#013c44]">
              Reg. No: {doctorHeader.registrationNumber}
            </div>
          )}
          <div className="text-[9.5px] text-[#64748b] pt-0.5">
            {[doctorHeader.clinicAddress, doctorHeader.contactNumber ? `Ph: ${doctorHeader.contactNumber}` : '']
              .filter(Boolean)
              .join(' • ')}
          </div>
          {doctorHeader.opdTimings && (
            <div className="text-[9px] text-[#64748b] whitespace-nowrap">
              OPD: {doctorHeader.opdTimings}
            </div>
          )}
        </div>

        {/* Right Header: Document Title & Single Consultation Date */}
        <div className="text-right space-y-1">
          <div className="text-[12px] font-bold text-[#013c44] tracking-wider uppercase">
            {documentTitle}
          </div>
          <div className="text-[10px] text-[#64748b] font-medium">
            Consultation Date: <span className="font-bold text-[#1e293b]">{consultationDate}</span>
          </div>
          <div className="text-[9px] text-[#4ba09f] font-mono tracking-wide">
            OPD MEDICAL RECORD
          </div>
        </div>
      </div>

      {/* ========================================================
          2. PATIENT PARTICULARS STRIP (Balanced 2-row grid, 20px+ gaps)
          Soft ice-blue tint #f1fbfd, NO duplicate date, no red/green
          ======================================================== */}
      <div
        className="my-3.5 rounded-lg border border-[#d1f0f4] p-3 text-[10px] space-y-2.5"
        style={{ backgroundColor: '#f1fbfd' }}
      >
        {/* Row 1: Patient Name, UHID, Age/Sex, Visit Type */}
        <div className="grid grid-cols-12 gap-x-6 gap-y-1 items-center">
          <div className="col-span-4">
            <span className="text-[9px] font-bold text-[#64748b] uppercase tracking-wider block">
              PATIENT
            </span>
            <span className="text-[11.5px] font-bold text-[#013c44] tracking-wide block truncate">
              {patient.fullName ? patient.fullName.toUpperCase() : 'ANONYMOUS'}
            </span>
          </div>

          <div className="col-span-3">
            <span className="text-[9px] font-bold text-[#64748b] uppercase tracking-wider block">
              UHID
            </span>
            <span className="font-mono font-bold text-[#013c44] text-[10.5px] block">
              {patient.uhid || 'UHID-2026-0001'}
            </span>
          </div>

          <div className="col-span-3">
            <span className="text-[9px] font-bold text-[#64748b] uppercase tracking-wider block">
              AGE / SEX
            </span>
            <span className="font-semibold text-[#1e293b] text-[10px] block">
              {patient.age ? `${patient.age} Y` : '-'} / {patient.sex || '-'}
            </span>
          </div>

          <div className="col-span-2 text-right">
            <span className="text-[9px] font-bold text-[#64748b] uppercase tracking-wider block mb-0.5">
              VISIT
            </span>
            <span className="inline-block px-2 py-0.5 rounded bg-white text-[#013c44] border border-[#d1f0f4] text-[9px] font-bold tracking-wide">
              {patient.visitType || 'New Visit'}
            </span>
          </div>
        </div>

        {/* Row 2: Phone, Occupation, Address, Allergies (Generous 20px+ column spacing) */}
        <div className="grid grid-cols-12 gap-x-6 gap-y-1 pt-2 border-t border-[#d1f0f4]/80 text-[#1e293b]">
          <div className="col-span-3">
            <span className="text-[9px] font-bold text-[#64748b] uppercase tracking-wider block">
              PHONE
            </span>
            <span className="font-mono text-[9.5px] block">{patient.phoneNumber || 'N/A'}</span>
          </div>

          <div className="col-span-3">
            <span className="text-[9px] font-bold text-[#64748b] uppercase tracking-wider block">
              OCCUPATION
            </span>
            <span className="text-[9.5px] block truncate">{patient.occupation || 'Not Specified'}</span>
          </div>

          <div className="col-span-3">
            <span className="text-[9px] font-bold text-[#64748b] uppercase tracking-wider block">
              ADDRESS
            </span>
            <span className="text-[9.5px] block truncate">{patient.address || 'OPD Consultation'}</span>
          </div>

          <div className="col-span-3">
            <span className="text-[9px] font-bold text-[#64748b] uppercase tracking-wider block">
              ALLERGIES
            </span>
            {hasAllergies ? (
              <span className="text-[9.5px] font-bold text-[#013c44] block truncate flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#013c44] inline-block shrink-0"></span>
                <span>{patient.knownAllergies}</span>
              </span>
            ) : (
              <span className="text-[9.5px] text-[#64748b] block">
                NKDA (No Known Allergies)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================
          DOCUMENT BODY: SHEET 1 (OPD VISIT SHEET)
          ======================================================== */}
      {type === 'record' && (
        <div className="space-y-3">
          {/* Chief Complaints (Renamed from Micro-HOPI title per spec) */}
          {clinical.chiefComplaints.length > 0 && (
            <div className="space-y-1.5 pt-1" style={{ breakInside: 'avoid' }}>
              <div className="text-[10.5px] font-bold text-[#013c44] tracking-wide uppercase border-b border-[#013c44]/20 pb-1">
                CHIEF COMPLAINTS
              </div>
              <div className="space-y-1.5 pt-0.5">
                {clinical.chiefComplaints.map((c) => {
                  const hopi = clinical.microHopi[c.name] || ({} as any);
                  const durOnset = [hopi.duration, hopi.onsetCourse].filter(Boolean).join(' • ');
                  const factors = [
                    hopi.aggravating ? `Aggravating: ${hopi.aggravating}` : null,
                    hopi.relieving ? `Relieving: ${hopi.relieving}` : null,
                    hopi.others ? `Note: ${hopi.others}` : null,
                  ].filter(Boolean).join(' | ');

                  return (
                    <div
                      key={c.id || c.name}
                      className="px-2.5 py-1.5 rounded bg-[#f1fbfd]/50 border-b border-[#d1f0f4] text-[9.5px] space-y-0.5"
                    >
                      <div className="flex items-center justify-between font-bold text-[#1e293b]">
                        <span className="tracking-wide uppercase text-[10px] text-[#013c44]">{c.name}</span>
                        {durOnset && (
                          <span className="font-semibold text-[#013c44] text-[9px] bg-white px-2 py-0.5 rounded border border-[#d1f0f4]">
                            {durOnset}
                          </span>
                        )}
                      </div>
                      {factors && (
                        <div className="text-[#64748b] text-[9px] leading-relaxed">
                          {factors}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pertinent Clinical History (Separated cleanly) */}
          {(positiveItems.length > 0 || negativeItems.length > 0) && (
            <div className="space-y-1 pt-2" style={{ breakInside: 'avoid' }}>
              <div className="text-[10.5px] font-bold text-[#013c44] tracking-wide uppercase border-b border-[#013c44]/20 pb-1">
                PERTINENT CLINICAL HISTORY
              </div>
              <div className="text-[9.5px] text-[#1e293b] space-y-1 pt-0.5">
                {positiveItems.length > 0 && (
                  <div className="leading-relaxed">
                    <span className="font-bold text-[#013c44]">History of: </span>
                    <span>{positiveItems.join(', ')}.</span>
                  </div>
                )}
                {negativeItems.length > 0 && (
                  <div className="leading-relaxed pt-0.5">
                    <span className="font-bold text-[#64748b]">No history of: </span>
                    <span className="text-[#64748b]">{negativeItems.join(', ')}.</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Past & Family Medical History */}
          {(clinical.pastHistory?.selected?.length > 0 ||
            clinical.pastHistory?.others ||
            clinical.familyHistory?.selected?.length > 0 ||
            clinical.familyHistory?.others) && (
            <div className="space-y-1 pt-2" style={{ breakInside: 'avoid' }}>
              <div className="text-[10.5px] font-bold text-[#013c44] tracking-wide uppercase border-b border-[#013c44]/20 pb-1">
                PAST MEDICAL & FAMILY HISTORY
              </div>
              <div className="text-[9.5px] text-[#1e293b] space-y-0.5 pt-0.5">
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
          <div className="space-y-1.5 pt-2" style={{ breakInside: 'avoid' }}>
            <div className="text-[10.5px] font-bold text-[#013c44] tracking-wide uppercase border-b border-[#013c44]/20 pb-1">
              VITALS & PHYSICAL EXAMINATION
            </div>
            {/* Inline Vitals Strip with Clear Unit Separation */}
            <div className="flex flex-wrap gap-2 text-[9px] pt-1">
              {v.bp && (
                <span className="px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b]">
                  <b className="text-[#64748b]">BP:</b> {v.bp} mmHg
                </span>
              )}
              {v.pulse && (
                <span className="px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b]">
                  <b className="text-[#64748b]">Pulse:</b> {v.pulse} /min
                </span>
              )}
              {v.temp && (
                <span className="px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b]">
                  <b className="text-[#64748b]">Temp:</b> {v.temp} {v.tempUnit || '°F'}
                </span>
              )}
              {v.spo2 && (
                <span className="px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b]">
                  <b className="text-[#64748b]">SpO2:</b> {v.spo2}%
                </span>
              )}
              {v.rr && (
                <span className="px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b]">
                  <b className="text-[#64748b]">RR:</b> {v.rr} /min
                </span>
              )}
              {v.height && (
                <span className="px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b]">
                  <b className="text-[#64748b]">Height:</b> {v.height} cm
                </span>
              )}
              {v.weight && (
                <span className="px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#1e293b]">
                  <b className="text-[#64748b]">Weight:</b> {v.weight} kg
                </span>
              )}
              {v.bmi && (
                <span className="px-2 py-0.5 bg-[#f1fbfd] border border-[#d1f0f4] rounded text-[#013c44] font-bold">
                  <b className="text-[#64748b]">BMI:</b> {v.bmi} kg/m²
                </span>
              )}
            </div>

            {/* Explicitly Entered Examination Findings Only */}
            {examItems.length > 0 && (
              <div className="text-[9.5px] text-[#1e293b] space-y-0.5 pt-1">
                {examItems.map((item, idx) => (
                  <div key={idx} className="leading-snug">
                    • {item}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Working Diagnosis: Prominent Line Preceding Rx Table */}
          {diagnoses.length > 0 && (
            <div className="space-y-1 pt-2" style={{ breakInside: 'avoid' }}>
              <div className="text-[10.5px] font-bold text-[#013c44] tracking-wide uppercase border-b border-[#013c44]/20 pb-1">
                PROVISIONAL / WORKING DIAGNOSIS
              </div>
              <div className="text-[11.5px] font-bold text-[#013c44] pt-0.5 tracking-wide">
                {diagnoses.join('; ')}
              </div>
            </div>
          )}

          {/* Prescribed Medications Table (Rx) */}
          {medications.length > 0 && (
            <div className="space-y-1 pt-2" style={{ breakInside: 'avoid' }}>
              <div className="text-[10.5px] font-bold text-[#013c44] tracking-wide uppercase border-b border-[#013c44]/20 pb-1">
                PRESCRIBED MEDICATIONS (RX)
              </div>
              <div className="border border-slate-200 rounded-md overflow-hidden pt-0.5">
                <table className="w-full text-left text-[9.5px]">
                  <thead className="bg-[#f1fbfd] text-[#013c44] font-bold border-b border-[#d1f0f4]">
                    <tr>
                      <th className="p-2.5">Generic Medicine</th>
                      <th className="p-2.5">Form & Strength</th>
                      <th className="p-2.5">Freq & Timing</th>
                      <th className="p-2.5 text-center">Duration</th>
                      <th className="p-2.5 text-right">Total Qty</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {medications.map((m) => {
                      const hinTiming = TIMING_TRANSLATIONS[m.timing];
                      return (
                        <tr key={m.id} className="hover:bg-slate-50/50">
                          <td className="p-2.5">
                            <div className="font-bold text-[#1e293b] text-[10px] tracking-wide uppercase">
                              {m.genericName}
                            </div>
                            {m.brandName && (
                              <div className="text-[8.5px] text-[#64748b]">
                                Brand: {m.brandName}
                              </div>
                            )}
                          </td>
                          <td className="p-2.5">
                            <span className="font-semibold">{m.dosageForm}</span>
                            {m.strength && <span className="font-mono text-[#64748b]"> {m.strength}</span>}
                          </td>
                          <td className="p-2.5">
                            <span className="font-mono font-bold text-[#013c44]">{m.frequency}</span>
                            <div className="text-[#1e293b] text-[9px]">{m.timing}</div>
                            {isBilingual && hinTiming && (
                              <div className="text-[#013c44] text-[8.5px] font-devanagari pt-0.5">({hinTiming})</div>
                            )}
                          </td>
                          <td className="p-2.5 font-medium text-[#1e293b] text-center">{m.duration}</td>
                          <td className="p-2.5 font-mono font-bold text-[#013c44] text-right">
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
            <div className="space-y-1 pt-2" style={{ breakInside: 'avoid' }}>
              <div className="text-[10.5px] font-bold text-[#013c44] tracking-wide uppercase border-b border-[#013c44]/20 pb-1">
                ORDERED INVESTIGATIONS ({labOrders.length})
              </div>
              <div className="grid grid-cols-3 gap-2 text-[9.5px] pt-0.5">
                {depts.map((d) => {
                  const tests = labOrders.filter((o) => o.department === d);
                  if (tests.length === 0) return null;
                  return (
                    <div key={d} className="p-2.5 rounded border border-slate-200 bg-slate-50/50 space-y-1">
                      <div className="font-bold text-[#013c44] uppercase text-[9px] border-b border-slate-200 pb-0.5">
                        {d}
                      </div>
                      <div className="space-y-0.5">
                        {tests.map((t) => (
                          <div key={t.id} className="text-[#1e293b]">
                            • {t.testName}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Advice & Follow-Up (Clean Typographic Markers, NO [!] Artifacts) */}
          {(selectedGeneralAdvice.length > 0 ||
            selectedRedFlags.length > 0 ||
            advice.customAdvice ||
            advice.followUp) && (
            <div className="space-y-2 pt-2" style={{ breakInside: 'avoid' }}>
              <div className="text-[10.5px] font-bold text-[#013c44] tracking-wide uppercase border-b border-[#013c44]/20 pb-1">
                ADVICE & FOLLOW-UP INSTRUCTIONS
              </div>
              <div className="space-y-2 text-[9.5px] pt-0.5">
                {selectedGeneralAdvice.map((item) => (
                  <div key={item!.id} className="leading-snug">
                    <div className="font-semibold text-[#1e293b] flex items-start gap-1.5">
                      <span className="text-[#4ba09f] font-bold">•</span>
                      <span>{item!.english}</span>
                    </div>
                    {isBilingual && (
                      <div className="text-[#013c44] text-[9px] pl-3.5 font-devanagari pt-0.5">
                        {item!.hindi}
                      </div>
                    )}
                  </div>
                ))}

                {advice.customAdvice && (
                  <div className="leading-snug">
                    <div className="font-semibold text-[#1e293b] flex items-start gap-1.5">
                      <span className="text-[#4ba09f] font-bold">•</span>
                      <span>{advice.customAdvice}</span>
                    </div>
                  </div>
                )}

                {/* Red Flags / Emergency Warnings without literal [!] */}
                {selectedRedFlags.map((item) => (
                  <div key={item!.id} className="leading-snug pt-0.5">
                    <div className="font-bold text-[#013c44] flex items-start gap-1.5">
                      <span className="inline-block w-2 h-2 rounded-full bg-[#013c44] mt-1 shrink-0"></span>
                      <span>{item!.english}</span>
                    </div>
                    {isBilingual && (
                      <div className="text-[#013c44] text-[9px] pl-3.5 font-devanagari pt-0.5">
                        {item!.hindi}
                      </div>
                    )}
                  </div>
                ))}

                {/* Follow up review */}
                {advice.followUp && (
                  <div className="p-2.5 rounded bg-[#f1fbfd] border border-[#d1f0f4] text-[10px] mt-2">
                    <span className="font-bold text-[#013c44]">Review / Follow-Up: </span>
                    <span className="font-semibold text-[#1e293b]">{advice.followUp}</span>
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
        <div className="space-y-4">
          {/* Working Diagnosis if present */}
          {diagnoses.length > 0 && (
            <div className="space-y-0.5 pt-1" style={{ breakInside: 'avoid' }}>
              <div className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider">
                Diagnosis / Indication:
              </div>
              <div className="text-[11.5px] font-bold text-[#013c44]">
                {diagnoses.join('; ')}
              </div>
            </div>
          )}

          {/* Prescribed Medications Table (Without Serial Numbers) */}
          <div className="space-y-1.5 pt-1" style={{ breakInside: 'avoid' }}>
            <div className="flex justify-between items-center border-b border-[#013c44]/20 pb-1">
              <span className="text-[11px] font-bold text-[#013c44] uppercase tracking-wide">
                Medications to Dispense (Rx)
              </span>
              <span className="text-[9.5px] text-[#64748b]">
                Generic names in CAPITALS per Indian NMC standard
              </span>
            </div>

            <div className="border border-slate-200 rounded-md overflow-hidden">
              <table className="w-full text-left text-[10px]">
                <thead className="bg-[#f1fbfd] text-[#013c44] font-bold border-b border-[#d1f0f4]">
                  <tr>
                    <th className="p-2.5">Generic Drug Name</th>
                    <th className="p-2.5">Dosage Form</th>
                    <th className="p-2.5">Frequency & Timing</th>
                    <th className="p-2.5 text-center">Duration</th>
                    <th className="p-2.5 text-right">Total Dispense</th>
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
                          <td className="p-2.5">
                            <div className="font-bold text-[#1e293b] text-[11px] tracking-wide uppercase">
                              {m.genericName}
                            </div>
                            {m.brandName && (
                              <div className="text-[9px] text-[#64748b]">
                                Brand: {m.brandName}
                              </div>
                            )}
                          </td>
                          <td className="p-2.5">
                            <span className="font-semibold text-[#1e293b]">{m.dosageForm}</span>
                            {m.strength && (
                              <span className="font-mono text-[#64748b] text-[9.5px]"> {m.strength}</span>
                            )}
                          </td>
                          <td className="p-2.5">
                            <span className="font-mono font-bold text-[#013c44]">{m.frequency}</span>
                            <div className="text-[#1e293b] text-[9.5px]">{m.timing}</div>
                            {isBilingual && hinTiming && (
                              <div className="text-[#013c44] text-[9px] font-devanagari pt-0.5">({hinTiming})</div>
                            )}
                          </td>
                          <td className="p-2.5 font-medium text-[#1e293b] text-center">{m.duration}</td>
                          <td className="p-2.5 font-mono font-bold text-[#013c44] text-right text-[10.5px]">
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

          {/* Advice & Follow-Up Instructions */}
          {(selectedGeneralAdvice.length > 0 ||
            selectedRedFlags.length > 0 ||
            advice.customAdvice ||
            advice.followUp) && (
            <div className="space-y-2 pt-2" style={{ breakInside: 'avoid' }}>
              <div className="text-[10.5px] font-bold text-[#013c44] tracking-wide uppercase border-b border-[#013c44]/20 pb-1">
                Patient Instructions & Follow-Up
              </div>
              <div className="space-y-2 text-[9.5px] pt-0.5">
                {selectedGeneralAdvice.map((item) => (
                  <div key={item!.id} className="leading-snug">
                    <div className="font-semibold text-[#1e293b] flex items-start gap-1.5">
                      <span className="text-[#4ba09f] font-bold">•</span>
                      <span>{item!.english}</span>
                    </div>
                    {isBilingual && (
                      <div className="text-[#013c44] text-[9px] pl-3.5 font-devanagari pt-0.5">
                        {item!.hindi}
                      </div>
                    )}
                  </div>
                ))}

                {advice.customAdvice && (
                  <div className="leading-snug">
                    <div className="font-semibold text-[#1e293b] flex items-start gap-1.5">
                      <span className="text-[#4ba09f] font-bold">•</span>
                      <span>{advice.customAdvice}</span>
                    </div>
                  </div>
                )}

                {/* Red Flags / Emergency Warnings without literal [!] */}
                {selectedRedFlags.map((item) => (
                  <div key={item!.id} className="leading-snug pt-0.5">
                    <div className="font-bold text-[#013c44] flex items-start gap-1.5">
                      <span className="inline-block w-2 h-2 rounded-full bg-[#013c44] mt-1 shrink-0"></span>
                      <span>{item!.english}</span>
                    </div>
                    {isBilingual && (
                      <div className="text-[#013c44] text-[9px] pl-3.5 font-devanagari pt-0.5">
                        {item!.hindi}
                      </div>
                    )}
                  </div>
                ))}

                {advice.followUp && (
                  <div className="p-2.5 rounded bg-[#f1fbfd] border border-[#d1f0f4] text-[10px] mt-2">
                    <span className="font-bold text-[#013c44]">Review / Follow-Up: </span>
                    <span className="font-semibold text-[#1e293b]">{advice.followUp}</span>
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
        <div className="space-y-4">
          {/* Indication / Provisional Diagnosis */}
          {diagnoses.length > 0 && (
            <div className="space-y-0.5 pt-1" style={{ breakInside: 'avoid' }}>
              <div className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider">
                Clinical Indication / Diagnosis:
              </div>
              <div className="text-[11.5px] font-bold text-[#013c44]">
                {diagnoses.join('; ')}
              </div>
            </div>
          )}

          {/* Grouped Laboratory Requisitions (Without Serial Numbers) */}
          <div className="space-y-3 pt-1" style={{ breakInside: 'avoid' }}>
            <div className="text-[11px] font-bold text-[#013c44] uppercase tracking-wide border-b border-[#013c44]/20 pb-1">
              Investigations Requisitioned ({labOrders.length})
            </div>

            {depts.map((dept) => {
              const tests = labOrders.filter((o) => o.department === dept);
              if (tests.length === 0) return null;

              return (
                <div key={dept} className="border border-slate-200 rounded-md overflow-hidden">
                  <div className="bg-[#f1fbfd] px-3 py-1.5 font-bold text-[#013c44] text-[10.5px] border-b border-[#d1f0f4] uppercase tracking-wide">
                    {dept} Department
                  </div>
                  <div className="p-3 grid grid-cols-2 gap-x-6 gap-y-1.5 text-[10px]">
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
                <div className="bg-[#f1fbfd] px-3 py-1.5 font-bold text-[#013c44] text-[10.5px] border-b border-[#d1f0f4] uppercase tracking-wide">
                  Additional / Other Investigations
                </div>
                <div className="p-3 grid grid-cols-2 gap-x-6 gap-y-1.5 text-[10px]">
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
              className="p-3 rounded-lg border border-[#d1f0f4] space-y-2 mt-4"
              style={{ backgroundColor: '#f1fbfd', breakInside: 'avoid' }}
            >
              <div className="text-[10px] font-bold text-[#013c44] uppercase tracking-wider">
                Special Patient Preparation & Sample Collection Instructions:
              </div>
              <div className="space-y-2 text-[9.5px]">
                {activePrereqs.map((prereq, idx) => (
                  <div key={idx} className="leading-snug">
                    <div className="font-semibold text-[#1e293b] flex items-start gap-1.5">
                      <span className="text-[#4ba09f] font-bold">•</span>
                      <span>{prereq.english}</span>
                    </div>
                    {isBilingual && (
                      <div className="text-[#013c44] text-[9px] pl-3.5 font-devanagari pt-0.5">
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

      {/* ========================================================
          CLEAN PHYSICAL SIGNATURE LINE (Anchored Bottom Right)
          Generous vertical breathing room
          ======================================================== */}
      <div className="mt-12 pt-6 flex justify-end" style={{ breakInside: 'avoid' }}>
        <div className="w-56 text-right space-y-1">
          {/* Clean horizontal signature line */}
          <div className="border-t border-slate-400 w-44 ml-auto mb-2"></div>
          <div className="text-[11px] font-bold text-[#1e293b] leading-tight">
            {docName}
          </div>
          <div className="text-[9.5px] text-[#64748b]">
            {doctorHeader.qualifications || 'MBBS, MD'}
          </div>
          {hasRegNo && (
            <div className="text-[9px] text-[#013c44] font-medium">
              Reg. No: {doctorHeader.registrationNumber}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
