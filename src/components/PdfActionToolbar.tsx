import React, { useState } from 'react';
import { FileText, Pill, FlaskConical, Download, Eye, Loader2, Share2, MessageCircle } from 'lucide-react';
import { DoctorHeader } from '../types/doctor';
import { PatientDetails } from '../types/patient';
import { ClinicalWorkflowState } from '../types/clinical';
import { MedicationItem } from '../types/prescription';
import { LabOrderItem } from '../types/labs';
import { AdviceDetails } from '../types';
import { exportA4Document } from '../utils/pdf/htmlPdfExport';
import { formatDisplayTime, normalizeTime24WithSeconds } from '../utils/age';
import { savePatientToCache } from '../utils/storage';

interface PdfActionToolbarProps {
  doctorHeader: DoctorHeader;
  patient: PatientDetails;
  clinical: ClinicalWorkflowState;
  medications: MedicationItem[];
  labOrders: LabOrderItem[];
  advice: AdviceDetails;
  onScrollToPreview?: () => void;
}

export const PdfActionToolbar: React.FC<PdfActionToolbarProps> = ({
  doctorHeader,
  patient,
  clinical,
  medications,
  labOrders,
  advice,
}) => {
  const [loadingPdf, setLoadingPdf] = useState<string | null>(null);

  const sanitizeName = (name: string) => (name || 'Patient').replace(/[^a-zA-Z0-9]/g, '_');

  const beforeDownload = async () => {
    const visitPatient = { ...patient, visitTime: normalizeTime24WithSeconds(patient.visitTime) };
    if (visitPatient.fullName && visitPatient.phoneNumber) {
      await savePatientToCache(visitPatient);
    }
    return visitPatient;
  };

  const handleDownloadVisitSheet = async () => {
    setLoadingPdf('visit_sheet');
    try {
      const visitPatient = await beforeDownload();
      const filename = `OPD_Visit_Sheet_${sanitizeName(patient.fullName)}_${patient.visitDate}.pdf`;
      await exportA4Document({
        type: 'record',
        doctorHeader,
        patient: visitPatient,
        clinical,
        medications,
        labOrders,
        advice,
        filename,
      });
    } finally {
      setLoadingPdf(null);
    }
  };

  const handleDownloadPrescription = async () => {
    setLoadingPdf('prescription');
    try {
      const visitPatient = await beforeDownload();
      const filename = `Prescription_Rx_${sanitizeName(patient.fullName)}_${patient.visitDate}.pdf`;
      await exportA4Document({
        type: 'prescription',
        doctorHeader,
        patient: visitPatient,
        clinical,
        medications,
        labOrders,
        advice,
        filename,
      });
    } finally {
      setLoadingPdf(null);
    }
  };

  const handleDownloadLabOrders = async () => {
    if (labOrders.length === 0) return;
    setLoadingPdf('labs');
    try {
      const visitPatient = await beforeDownload();
      const filename = `Lab_Orders_${sanitizeName(patient.fullName)}_${patient.visitDate}.pdf`;
      await exportA4Document({
        type: 'labs',
        doctorHeader,
        patient: visitPatient,
        clinical,
        medications,
        labOrders,
        advice,
        filename,
      });
    } finally {
      setLoadingPdf(null);
    }
  };

  const handlePreviewPdf = async (type: 'record' | 'prescription' | 'labs') => {
    if (type === 'labs' && labOrders.length === 0) return;
    setLoadingPdf(`preview_${type}`);
    try {
      const visitPatient = await beforeDownload();
      const pdf = await exportA4Document({
        type,
        doctorHeader,
        patient: visitPatient,
        clinical,
        medications,
        labOrders,
        advice,
      });
      const blobUrl = pdf.output('bloburl');
      window.open(blobUrl, '_blank');
    } finally {
      setLoadingPdf(null);
    }
  };

  // On sharing, strictly send the OPD Visit Sheet as requested
  const handleShareDocument = async () => {
    setLoadingPdf('share');
    try {
      const visitPatient = await beforeDownload();
      const safeName = (patient.fullName || 'Patient').replace(/[^a-zA-Z0-9]/g, '_');
      const dateStr = patient.visitDate || new Date().toISOString().split('T')[0];
      const filename = `OPD_Visit_Sheet_${safeName}_${dateStr}.pdf`;

      // Strictly generate the comprehensive OPD Visit Sheet PDF ('record')
      const pdf = await exportA4Document({
        type: 'record',
        doctorHeader,
        patient: visitPatient,
        clinical,
        medications,
        labOrders,
        advice,
      });

      let fileShared = false;
      if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare) {
        try {
          const blob = pdf.output('blob');
          const file = new File([blob], filename, { type: 'application/pdf' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: `${patient.fullName || 'Patient'} - OPD Visit Sheet`,
              text: `Medical document for ${patient.fullName || 'Patient'} from ${doctorHeader.clinicName || 'Clinic'}`,
              files: [file],
            });
            fileShared = true;
          }
        } catch (e: any) {
          if (e.name === 'AbortError') return;
        }
      }

      if (!fileShared) {
        pdf.save(filename);
        const rawPhone = (patient.phoneNumber || '').replace(/[^0-9]/g, '');
        const phone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
        const ageDisplay = patient.age
          ? (patient.age.includes('Y') || patient.age.includes('M') || patient.age.includes('D') ? patient.age : `${patient.age} Y`)
          : '';
        const lines = [
          `*${doctorHeader.clinicName || 'OPD CLINICAL CARE'}*`,
          `*Doctor:* ${doctorHeader.doctorName} (${doctorHeader.qualifications || 'MBBS'})`,
          `*Document:* OPD VISIT SHEET`,
          `*Patient:* ${patient.fullName || 'Patient'} | UHID: ${patient.uhid || 'N/A'}`,
          ageDisplay ? `*Age/Sex:* ${ageDisplay} / ${patient.sex || ''}` : '',
          `*Date:* ${patient.visitDate || new Date().toISOString().split('T')[0]}`,
          patient.visitTime ? `*Time:* ${formatDisplayTime(patient.visitTime)}` : '',
          clinical.workingDiagnosis?.selected?.length ? `*Diagnosis:* ${clinical.workingDiagnosis.selected.join(', ')}` : '',
        ].filter(Boolean);

        if (clinical.chiefComplaints.length > 0) {
          lines.push('\n*CHIEF COMPLAINTS:*');
          clinical.chiefComplaints.forEach((c) => {
            const hopi = clinical.microHopi ? clinical.microHopi[c.name] : undefined;
            const details = [hopi?.duration, hopi?.onsetCourse].filter(Boolean).join(', ');
            lines.push(`• ${c.name}${details ? ` (${details})` : ''}`);
          });
        }

        if (medications.length > 0) {
          lines.push('\n*PRESCRIBED MEDICINES:*');
          medications.forEach((m) => {
            lines.push(`• *${m.genericName.toUpperCase()}* - ${m.frequency} (${m.duration})`);
          });
        }

        if (labOrders.length > 0) {
          lines.push('\n*ORDERED LAB TESTS:*');
          labOrders.forEach((l) => {
            lines.push(`• ${l.testName} (${l.department})`);
          });
        }

        if (advice.followUp) {
          lines.push(`\n*Follow-Up:* ${advice.followUp}`);
        }

        const msg = lines.join('\n');
        const url = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
        window.open(url, '_blank');
      }
    } finally {
      setLoadingPdf(null);
    }
  };

  return (
    <div className="no-print sticky bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-lg px-4 py-3">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Left summary pill */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-700">
            <span className="w-2.5 h-2.5 rounded-full bg-[#013c44] animate-pulse" />
            <span>A4 Document Exports:</span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="px-2.5 py-0.5 rounded bg-[#f1fbfd] text-[#013c44] font-semibold border border-[#d1f0f4]">
              {clinical.chiefComplaints.length} Complaints
            </span>
            <span className="px-2.5 py-0.5 rounded bg-[#f1fbfd] text-[#013c44] font-semibold border border-[#d1f0f4]">
              {medications.length} Meds
            </span>
            <span className="px-2.5 py-0.5 rounded bg-[#f1fbfd] text-[#013c44] font-semibold border border-[#d1f0f4]">
              {labOrders.length} Labs
            </span>
          </div>
        </div>

        {/* 3 PDF Generation Action Buttons + Share */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Share / WhatsApp Button */}
          <button
            type="button"
            onClick={handleShareDocument}
            disabled={loadingPdf !== null}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#013c44] bg-[#f1fbfd] hover:bg-[#e0f4f7] rounded-xl transition-colors border border-[#d1f0f4] shadow-xs disabled:opacity-60"
            title="Share Document via WhatsApp or Native Share"
          >
            {loadingPdf === 'share' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#013c44]" />
            ) : (
              <Share2 className="w-3.5 h-3.5 text-[#013c44]" />
            )}
            <span>Share / WhatsApp</span>
          </button>
          {/* 1. OPD Visit Sheet PDF */}
          <div className="inline-flex rounded-xl shadow-xs">
            <button
              type="button"
              onClick={handleDownloadVisitSheet}
              disabled={loadingPdf !== null}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200/90 rounded-l-xl transition-colors border border-r-0 border-slate-300 disabled:opacity-60"
              title="Download OPD Visit Sheet PDF"
            >
              {loadingPdf === 'visit_sheet' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#013c44]" />
              ) : (
                <FileText className="w-3.5 h-3.5 text-[#013c44]" />
              )}
              <span>OPD Visit Sheet</span>
              <Download className="w-3 h-3 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => handlePreviewPdf('record')}
              disabled={loadingPdf !== null}
              className="p-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-r-xl border border-slate-300 disabled:opacity-60"
              title="Preview OPD Visit Sheet in Browser"
            >
              {loadingPdf === 'preview_record' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#013c44]" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {/* 2. Prescription Slip (Rx) PDF */}
          <div className="inline-flex rounded-xl shadow-xs">
            <button
              type="button"
              onClick={handleDownloadPrescription}
              disabled={loadingPdf !== null}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#013c44] hover:bg-[#024f5a] rounded-l-xl transition-colors border border-r-0 border-[#013c44] disabled:opacity-60"
              title="Download Prescription Slip (Rx) PDF"
            >
              {loadingPdf === 'prescription' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
              ) : (
                <Pill className="w-3.5 h-3.5 text-[#4ba09f]" />
              )}
              <span>Prescription Slip</span>
              <Download className="w-3 h-3 text-[#4ba09f]" />
            </button>
            <button
              type="button"
              onClick={() => handlePreviewPdf('prescription')}
              disabled={loadingPdf !== null}
              className="p-2 text-white bg-[#024f5a] hover:bg-[#035f6d] rounded-r-xl border border-[#024f5a] disabled:opacity-60"
              title="Preview Prescription Slip in Browser"
            >
              {loadingPdf === 'preview_prescription' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {/* 3. Lab Orders PDF */}
          <div className="inline-flex rounded-xl shadow-xs">
            <button
              type="button"
              onClick={handleDownloadLabOrders}
              disabled={loadingPdf !== null || labOrders.length === 0}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-l-xl transition-colors border border-r-0 ${
                labOrders.length > 0
                  ? 'bg-slate-100 text-slate-800 hover:bg-slate-200 border-slate-300'
                  : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
              } disabled:opacity-60`}
              title={labOrders.length > 0 ? 'Download Lab Orders PDF' : 'Add at least 1 lab test to enable Lab Orders PDF'}
            >
              {loadingPdf === 'labs' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#013c44]" />
              ) : (
                <FlaskConical className="w-3.5 h-3.5 text-[#013c44]" />
              )}
              <span>Lab Orders ({labOrders.length})</span>
              <Download className="w-3 h-3 opacity-60" />
            </button>
            <button
              type="button"
              onClick={() => handlePreviewPdf('labs')}
              disabled={loadingPdf !== null || labOrders.length === 0}
              className={`p-2 rounded-r-xl border ${
                labOrders.length > 0
                  ? 'text-slate-600 bg-slate-100 hover:bg-slate-200 border-slate-300'
                  : 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed'
              } disabled:opacity-60`}
              title="Preview Lab Orders in Browser"
            >
              {loadingPdf === 'preview_labs' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#013c44]" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
