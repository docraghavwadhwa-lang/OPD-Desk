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

  // Title mapping per requirements
  const documentTitle =
    type === 'record'
      ? 'OUTPATIENT CONSULTATION RECORD'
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

  // Systemic exam findings (only explicitly entered)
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
      className="a4-document-root bg-white text-[#1f2937] text-left mx-auto select-text"
      style={{
        width: '210mm',
        minHeight: '297mm',
        padding: '14mm 14mm 16mm 14mm',
        boxSizing: 'border-box',
        overflowWrap: 'break-word',
        fontFamily: "'Plus Jakarta Sans', 'Inter', 'Noto Sans Devanagari', -apple-system, sans-serif",
        lineHeight: 1.45,
        color: '#1f2937',
        backgroundColor: '#ffffff',
      }}
    >
      {/* ========================================================
          1. HEADER (Left: Clinic/Doctor Info, Right: Title/Date)
          ======================================================== */}
      <div className="flex justify-between items-start pb-3 border-b border-[#013c44]/15">
        {/* Left Header */}
        <div className="max-w-[125mm] space-y-0.5">
          <div className="text-[17px] font-bold tracking-tight text-[#013c44] leading-tight">
            {doctorHeader.clinicName || 'OPD CLINICAL CARE'}
          </div>
          <div className="text-[13px] font-bold text-[#1f2937] leading-tight">
            {docName}
          </div>
          <div className="text-[10px] text-slate-600 font-medium">
            {doctorHeader.qualifications || 'MBBS, MD'}
          </div>
          {hasRegNo && (
            <div className="text-[9.5px] font-semibold text-[#013c44]">
              Reg. No: {doctorHeader.registrationNumber}
            </div>
          )}
          <div className="text-[9.5px] text-slate-500 pt-0.5">
            {[doctorHeader.clinicAddress, doctorHeader.contactNumber ? `Ph: ${doctorHeader.contactNumber}` : '']
              .filter(Boolean)
              .join(' • ')}
          </div>
          {doctorHeader.opdTimings && (
            <div className="text-[9px] text-slate-500 whitespace-nowrap">
              OPD: {doctorHeader.opdTimings}
            </div>
          )}
        </div>

        {/* Right Header */}
        <div className="text-right space-y-1">
          <div className="text-[12px] font-bold text-[#013c44] tracking-wider uppercase">
            {documentTitle}
          </div>
          <div className="text-[10px] text-slate-600 font-medium">
            Consultation Date: <span className="font-bold text-[#1f2937]">{consultationDate}</span>
          </div>
          <div className="text-[9px] text-[#4ba09f] font-mono tracking-wide">
            OPD MEDICAL RECORD
          </div>
        </div>
      </div>

      {/* ========================================================
          2. PATIENT PARTICULARS STRIP (Soft ice-blue/teal tint #f1fbfd)
          ======================================================== */}
      <div
        className="my-3.5 rounded-lg border border-[#d1f0f4] p-3 text-[10px] space-y-1.5"
        style={{ backgroundColor: '#f1fbfd' }}
      >
        {/* Row 1: Patient Name, UHID, Age/Sex, Occupation, Visit Type */}
        <div className="grid grid-cols-12 gap-2 items-center">
          <div className="col-span-4">
            <span className="font-bold text-slate-500 uppercase tracking-wider text-[9px] mr-1">
              PATIENT:
            </span>
            <span className="font-bold text-[#1f2937] text-[11px] tracking-wide">
              {patient.fullName ? patient.fullName.toUpperCase() : 'ANONYMOUS'}
            </span>
          </div>

          <div className="col-span-3">
            <span className="font-bold text-slate-500 uppercase tracking-wider text-[9px] mr-1">
              UHID:
            </span>
            <span className="font-mono font-bold text-[#013c44] text-[10px]">
              {patient.uhid || 'UHID-2026-0001'}
            </span>
          </div>

          <div className="col-span-3">
            <span className="font-bold text-slate-500 uppercase tracking-wider text-[9px] mr-1">
              AGE/SEX:
            </span>
            <span className="font-semibold text-slate-800">
              {patient.age ? `${patient.age} Y` : '-'} / {patient.sex || '-'}
            </span>
          </div>

          <div className="col-span-2 text-right">
            <span className="font-semibold px-2 py-0.5 rounded bg-white text-[#013c44] border border-[#d1f0f4] text-[9.5px]">
              {patient.visitType || 'New Visit'}
            </span>
          </div>
        </div>

        {/* Row 2: Phone, Occupation, Address */}
        <div className="grid grid-cols-12 gap-2 text-slate-700 pt-0.5">
          <div className="col-span-4">
            <span className="font-bold text-slate-500 uppercase tracking-wider text-[9px] mr-1">
              PHONE:
            </span>
            <span className="font-mono">{patient.phoneNumber || 'N/A'}</span>
          </div>

          <div className="col-span-3">
            <span className="font-bold text-slate-500 uppercase tracking-wider text-[9px] mr-1">
              OCCUPATION:
            </span>
            <span>{patient.occupation || 'Not Specified'}</span>
          </div>

          <div className="col-span-5 truncate">
            <span className="font-bold text-slate-500 uppercase tracking-wider text-[9px] mr-1">
              ADDRESS:
            </span>
            <span>{patient.address || 'OPD Consultation'}</span>
          </div>
        </div>

        {/* Row 3: Drug Allergy Status (Strictly no red or green) */}
        <div className="pt-0.5 border-t border-[#d1f0f4]/80 flex justify-between items-center text-[9.5px]">
          <div>
            <span className="font-bold text-slate-500 uppercase tracking-wider mr-1">
              ALLERGIES:
            </span>
            {hasAllergies ? (
              <span className="font-bold text-[#013c44]">
                [!] {patient.knownAllergies}
              </span>
            ) : (
              <span className="text-slate-600 font-medium">
                NKDA (No Known Drug Allergies)
              </span>
            )}
          </div>
          <div className="text-slate-500 font-mono text-[9px]">
            Consultation Date: {consultationDate}
          </div>
        </div>
      </div>

      {/* ========================================================
          DOCUMENT BODY: SHEET 1 (OUTPATIENT CONSULTATION RECORD)
          ======================================================== */}
      {type === 'record' && (
        <div className="space-y-3.5">
          {/* Chief Complaints & Micro-HOPI */}
          {clinical.chiefComplaints.length > 0 && (
            <div className="space-y-1.5" style={{ breakInside: 'avoid' }}>
              <div className="text-[10.5px] font-bold text-[#013c44] tracking-wide uppercase border-b border-slate-200/80 pb-0.5">
                Chief Complaints & History of Present Illness (Micro-HOPI)
              </div>
              <div className="space-y-2 pt-0.5">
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
                      className="p-2 rounded bg-slate-50/70 border-l-2 border-[#4ba09f] text-[10px] space-y-0.5"
                    >
                      <div className="flex items-center justify-between font-bold text-[#1f2937]">
                        <span className="tracking-wide uppercase">{c.name}</span>
                        {durOnset && (
                          <span className="font-semibold text-[#013c44] text-[9.5px]">
                            {durOnset}
                          </span>
                        )}
                      </div>
                      {factors && (
                        <div className="text-slate-600 text-[9.5px] leading-relaxed">
                          {factors}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pertinent Clinical History (Natural sentences) */}
          {(positiveItems.length > 0 || negativeItems.length > 0) && (
            <div className="space-y-1" style={{ breakInside: 'avoid' }}>
              <div className="text-[10.5px] font-bold text-[#013c44] tracking-wide uppercase border-b border-slate-200/80 pb-0.5">
                Pertinent Clinical History
              </div>
              <div className="text-[10px] text-slate-700 space-y-1 pt-0.5">
                {positiveItems.length > 0 && (
                  <div className="leading-snug">
                    <span className="font-bold text-[#013c44]">History of: </span>
                    <span>{positiveItems.join(', ')}.</span>
                  </div>
                )}
                {negativeItems.length > 0 && (
                  <div className="leading-snug">
                    <span className="font-bold text-slate-600">No history of: </span>
                    <span>{negativeItems.join(', ')}.</span>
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
            <div className="space-y-1" style={{ breakInside: 'avoid' }}>
              <div className="text-[10.5px] font-bold text-[#013c44] tracking-wide uppercase border-b border-slate-200/80 pb-0.5">
                Past Medical & Family History
              </div>
              <div className="text-[10px] text-slate-700 space-y-0.5 pt-0.5">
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
                    <span className="font-bold text-slate-600">Family History: </span>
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
          <div className="space-y-1.5" style={{ breakInside: 'avoid' }}>
            <div className="text-[10.5px] font-bold text-[#013c44] tracking-wide uppercase border-b border-slate-200/80 pb-0.5">
              Vitals & Physical Examination
            </div>
            {/* Inline Vitals Strip */}
            <div className="flex flex-wrap gap-2 text-[9.5px] font-mono pt-0.5">
              {v.bp && (
                <span className="px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-slate-800">
                  <b className="font-sans text-slate-500">BP:</b> {v.bp} mmHg
                </span>
              )}
              {v.pulse && (
                <span className="px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-slate-800">
                  <b className="font-sans text-slate-500">Pulse:</b> {v.pulse} /min
                </span>
              )}
              {v.temp && (
                <span className="px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-slate-800">
                  <b className="font-sans text-slate-500">Temp:</b> {v.temp} °F
                </span>
              )}
              {v.spo2 && (
                <span className="px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-slate-800">
                  <b className="font-sans text-slate-500">SpO2:</b> {v.spo2}%
                </span>
              )}
              {v.rr && (
                <span className="px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-slate-800">
                  <b className="font-sans text-slate-500">RR:</b> {v.rr} /min
                </span>
              )}
              {v.weight && (
                <span className="px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-slate-800">
                  <b className="font-sans text-slate-500">Wt:</b> {v.weight} kg
                </span>
              )}
              {v.bmi && (
                <span className="px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-slate-800">
                  <b className="font-sans text-slate-500">BMI:</b> {v.bmi}
                </span>
              )}
            </div>

            {/* Explicitly Entered Examination Findings Only */}
            {examItems.length > 0 && (
              <div className="text-[10px] text-slate-700 space-y-0.5 pt-1">
                {examItems.map((item, idx) => (
                  <div key={idx} className="leading-snug">
                    • {item}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Working Diagnosis */}
          {diagnoses.length > 0 && (
            <div className="space-y-1" style={{ breakInside: 'avoid' }}>
              <div className="text-[10.5px] font-bold text-[#013c44] tracking-wide uppercase border-b border-slate-200/80 pb-0.5">
                Provisional / Working Diagnosis
              </div>
              <div className="text-[11px] font-bold text-[#1f2937] pt-0.5">
                {diagnoses.join('; ')}
              </div>
            </div>
          )}

          {/* Prescribed Medications Table (Without Serial Numbers) */}
          {medications.length > 0 && (
            <div className="space-y-1" style={{ breakInside: 'avoid' }}>
              <div className="text-[10.5px] font-bold text-[#013c44] tracking-wide uppercase border-b border-slate-200/80 pb-0.5">
                Prescribed Medications (Rx)
              </div>
              <div className="border border-slate-200 rounded-md overflow-hidden pt-0.5">
                <table className="w-full text-left text-[9.5px]">
                  <thead className="bg-[#f1fbfd] text-[#013c44] font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-2">Generic Medicine</th>
                      <th className="p-2">Form & Strength</th>
                      <th className="p-2">Freq & Timing</th>
                      <th className="p-2">Duration</th>
                      <th className="p-2 text-right">Total Qty</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {medications.map((m) => {
                      const hinTiming = TIMING_TRANSLATIONS[m.timing];
                      return (
                        <tr key={m.id} className="hover:bg-slate-50/50">
                          <td className="p-2">
                            <div className="font-bold text-[#1f2937] text-[10px] tracking-wide">
                              {m.genericName}
                            </div>
                            {m.brandName && (
                              <div className="text-[8.5px] text-slate-500">
                                Brand: {m.brandName}
                              </div>
                            )}
                          </td>
                          <td className="p-2">
                            <span className="font-semibold">{m.dosageForm}</span>
                            {m.strength && <span className="font-mono text-slate-500"> {m.strength}</span>}
                          </td>
                          <td className="p-2">
                            <span className="font-mono font-bold text-[#013c44]">{m.frequency}</span>
                            <div className="text-slate-600 text-[9px]">{m.timing}</div>
                            {isBilingual && hinTiming && (
                              <div className="text-[#013c44] text-[8.5px]">({hinTiming})</div>
                            )}
                          </td>
                          <td className="p-2 font-medium text-slate-700">{m.duration}</td>
                          <td className="p-2 font-mono font-bold text-[#013c44] text-right">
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
              <div className="text-[10.5px] font-bold text-[#013c44] tracking-wide uppercase border-b border-slate-200/80 pb-0.5">
                Ordered Investigations ({labOrders.length})
              </div>
              <div className="grid grid-cols-3 gap-2 text-[9.5px] pt-0.5">
                {depts.map((d) => {
                  const tests = labOrders.filter((o) => o.department === d);
                  if (tests.length === 0) return null;
                  return (
                    <div key={d} className="p-2 rounded border border-slate-200 bg-slate-50/50 space-y-1">
                      <div className="font-bold text-[#013c44] uppercase text-[9px] border-b border-slate-200 pb-0.5">
                        {d}
                      </div>
                      <div className="space-y-0.5">
                        {tests.map((t) => (
                          <div key={t.id} className="text-slate-800">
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

          {/* Advice & Follow-Up */}
          {(selectedGeneralAdvice.length > 0 ||
            selectedRedFlags.length > 0 ||
            advice.customAdvice ||
            advice.followUp) && (
            <div className="space-y-1.5" style={{ breakInside: 'avoid' }}>
              <div className="text-[10.5px] font-bold text-[#013c44] tracking-wide uppercase border-b border-slate-200/80 pb-0.5">
                Advice & Follow-Up Instructions
              </div>
              <div className="space-y-1.5 text-[9.5px] pt-0.5">
                {selectedGeneralAdvice.map((item) => (
                  <div key={item!.id} className="leading-snug">
                    <div className="font-semibold text-slate-800">• {item!.english}</div>
                    {isBilingual && (
                      <div className="text-[#013c44] text-[9px] pl-2.5">{item!.hindi}</div>
                    )}
                  </div>
                ))}
                {advice.customAdvice && (
                  <div className="leading-snug">
                    <div className="font-semibold text-slate-800">• {advice.customAdvice}</div>
                  </div>
                )}

                {/* Red Flags */}
                {selectedRedFlags.map((item) => (
                  <div key={item!.id} className="leading-snug pt-0.5">
                    <div className="font-bold text-[#013c44]">[!] {item!.english}</div>
                    {isBilingual && (
                      <div className="text-[#013c44] text-[9px] pl-3.5">{item!.hindi}</div>
                    )}
                  </div>
                ))}

                {/* Follow up review */}
                {advice.followUp && (
                  <div className="p-2 rounded bg-[#f1fbfd] border border-[#d1f0f4] text-[10px]">
                    <span className="font-bold text-[#013c44]">Review / Follow-Up: </span>
                    <span className="font-semibold text-slate-800">{advice.followUp}</span>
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
            <div className="space-y-0.5" style={{ breakInside: 'avoid' }}>
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Diagnosis / Indication:
              </div>
              <div className="text-[11px] font-bold text-[#1f2937]">
                {diagnoses.join('; ')}
              </div>
            </div>
          )}

          {/* Prescribed Medications Table (Without Serial Numbers) */}
          <div className="space-y-1.5" style={{ breakInside: 'avoid' }}>
            <div className="flex justify-between items-center border-b border-[#013c44]/20 pb-1">
              <span className="text-[11px] font-bold text-[#013c44] uppercase tracking-wide">
                Medications to Dispense (Rx)
              </span>
              <span className="text-[9.5px] text-slate-500">
                Generic names in CAPITALS per Indian NMC standard
              </span>
            </div>

            <div className="border border-slate-200 rounded-md overflow-hidden">
              <table className="w-full text-left text-[10px]">
                <thead className="bg-[#f1fbfd] text-[#013c44] font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-2.5">Generic Drug Name</th>
                    <th className="p-2.5">Dosage Form</th>
                    <th className="p-2.5">Frequency & Timing</th>
                    <th className="p-2.5">Duration</th>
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
                            <div className="font-bold text-[#1f2937] text-[11px] tracking-wide">
                              {m.genericName}
                            </div>
                            {m.brandName && (
                              <div className="text-[9px] text-slate-500">
                                Brand: {m.brandName}
                              </div>
                            )}
                          </td>
                          <td className="p-2.5">
                            <span className="font-semibold text-slate-800">{m.dosageForm}</span>
                            {m.strength && (
                              <span className="font-mono text-slate-500 text-[9.5px]"> {m.strength}</span>
                            )}
                          </td>
                          <td className="p-2.5">
                            <span className="font-mono font-bold text-[#013c44]">{m.frequency}</span>
                            <div className="text-slate-700 text-[9.5px]">{m.timing}</div>
                            {isBilingual && hinTiming && (
                              <div className="text-[#013c44] text-[9px]">({hinTiming})</div>
                            )}
                          </td>
                          <td className="p-2.5 font-medium text-slate-700">{m.duration}</td>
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
            <div className="space-y-1.5 pt-2" style={{ breakInside: 'avoid' }}>
              <div className="text-[10.5px] font-bold text-[#013c44] tracking-wide uppercase border-b border-slate-200/80 pb-0.5">
                Patient Instructions & Follow-Up
              </div>
              <div className="space-y-1.5 text-[9.5px] pt-0.5">
                {selectedGeneralAdvice.map((item) => (
                  <div key={item!.id} className="leading-snug">
                    <div className="font-semibold text-slate-800">• {item!.english}</div>
                    {isBilingual && (
                      <div className="text-[#013c44] text-[9px] pl-2.5">{item!.hindi}</div>
                    )}
                  </div>
                ))}
                {advice.customAdvice && (
                  <div className="leading-snug">
                    <div className="font-semibold text-slate-800">• {advice.customAdvice}</div>
                  </div>
                )}
                {selectedRedFlags.map((item) => (
                  <div key={item!.id} className="leading-snug pt-0.5">
                    <div className="font-bold text-[#013c44]">[!] {item!.english}</div>
                    {isBilingual && (
                      <div className="text-[#013c44] text-[9px] pl-3.5">{item!.hindi}</div>
                    )}
                  </div>
                ))}

                {advice.followUp && (
                  <div className="p-2 rounded bg-[#f1fbfd] border border-[#d1f0f4] text-[10px] mt-2">
                    <span className="font-bold text-[#013c44]">Review / Follow-Up: </span>
                    <span className="font-semibold text-slate-800">{advice.followUp}</span>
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
            <div className="space-y-0.5" style={{ breakInside: 'avoid' }}>
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Clinical Indication / Diagnosis:
              </div>
              <div className="text-[11px] font-bold text-[#1f2937]">
                {diagnoses.join('; ')}
              </div>
            </div>
          )}

          {/* Grouped Laboratory Requisitions (Without Serial Numbers) */}
          <div className="space-y-3" style={{ breakInside: 'avoid' }}>
            <div className="text-[11px] font-bold text-[#013c44] uppercase tracking-wide border-b border-[#013c44]/20 pb-1">
              Investigations Requisitioned ({labOrders.length})
            </div>

            {depts.map((dept) => {
              const tests = labOrders.filter((o) => o.department === dept);
              if (tests.length === 0) return null;

              return (
                <div key={dept} className="border border-slate-200 rounded-md overflow-hidden">
                  <div className="bg-[#f1fbfd] px-3 py-1.5 font-bold text-[#013c44] text-[10.5px] border-b border-slate-200 uppercase tracking-wide">
                    {dept} Department
                  </div>
                  <div className="p-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[10px]">
                    {tests.map((t) => (
                      <div key={t.id} className="flex items-center gap-1.5 text-slate-800">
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
                <div className="bg-[#f1fbfd] px-3 py-1.5 font-bold text-[#013c44] text-[10.5px] border-b border-slate-200 uppercase tracking-wide">
                  Additional / Other Investigations
                </div>
                <div className="p-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[10px]">
                  {customOrders.map((t) => (
                    <div key={t.id} className="flex items-center gap-1.5 text-slate-800">
                      <span className="text-[#4ba09f] font-bold">•</span>
                      <span className="font-medium">{t.testName}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Dynamic Test-Specific Patient Pre-Requisites (Requirement 5) */}
          {activePrereqs.length > 0 && (
            <div
              className="p-3 rounded-lg border border-[#d1f0f4] space-y-2 mt-4"
              style={{ backgroundColor: '#f1fbfd', breakInside: 'avoid' }}
            >
              <div className="text-[10px] font-bold text-[#013c44] uppercase tracking-wider">
                Special Patient Preparation & Sample Collection Instructions:
              </div>
              <div className="space-y-1.5 text-[9.5px]">
                {activePrereqs.map((prereq, idx) => (
                  <div key={idx} className="leading-snug">
                    <div className="font-semibold text-slate-800">• {prereq.english}</div>
                    {isBilingual && (
                      <div className="text-[#013c44] text-[9px] pl-2.5 font-sans">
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
          ======================================================== */}
      <div className="mt-8 pt-4 flex justify-end" style={{ breakInside: 'avoid' }}>
        <div className="w-56 text-right space-y-1">
          {/* Clean horizontal signature line */}
          <div className="border-t border-slate-400 w-40 ml-auto mb-2"></div>
          <div className="text-[11px] font-bold text-[#1f2937] leading-tight">
            {docName}
          </div>
          <div className="text-[9.5px] text-slate-600">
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
