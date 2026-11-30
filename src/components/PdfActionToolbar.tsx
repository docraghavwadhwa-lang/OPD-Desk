import React, { useState } from 'react';
import { FileText, Pill, FlaskConical, Download, Eye, Loader2 } from 'lucide-react';
import { DoctorHeader } from '../types/doctor';
import { PatientDetails } from '../types/patient';
import { ClinicalWorkflowState } from '../types/clinical';
import { MedicationItem } from '../types/prescription';
import { LabOrderItem } from '../types/labs';
import { AdviceDetails } from '../types';
import { generateCaseSheetPdf } from '../utils/pdf/caseSheetPdf';
import { generatePrescriptionSlipPdf } from '../utils/pdf/prescriptionSlipPdf';
import { generateLabOrdersPdf } from '../utils/pdf/labOrdersPdf';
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
  onScrollToPreview,
}) => {
  const [loadingPdf, setLoadingPdf] = useState<string | null>(null);

  const sanitizeName = (name: string) => (name || 'Patient').replace(/[^a-zA-Z0-9]/g, '_');

  const beforeDownload = async () => {
    if (patient.fullName && patient.phoneNumber) {
      await savePatientToCache(patient);
    }
  };

  const handleDownloadCaseSheet = async () => {
    setLoadingPdf('casesheet');
    try {
      await beforeDownload();
      const doc = generateCaseSheetPdf(doctorHeader, patient, clinical, medications, labOrders, advice);
      const filename = `Consultation_Record_${sanitizeName(patient.fullName)}_${patient.visitDate}.pdf`;
      doc.save(filename);
    } finally {
      setLoadingPdf(null);
    }
  };

  const handleDownloadPrescription = async () => {
    setLoadingPdf('prescription');
    try {
      await beforeDownload();
      const doc = generatePrescriptionSlipPdf(doctorHeader, patient, medications, advice);
      const filename = `Prescription_Rx_${sanitizeName(patient.fullName)}_${patient.visitDate}.pdf`;
      doc.save(filename);
    } finally {
      setLoadingPdf(null);
    }
  };

  const handleDownloadLabOrders = async () => {
    if (labOrders.length === 0) return;
    setLoadingPdf('labs');
    try {
      await beforeDownload();
      const provDiag = [
        ...(clinical.workingDiagnosis.selected || []),
        clinical.workingDiagnosis.others,
      ].filter(Boolean).join('; ');

      const doc = generateLabOrdersPdf(doctorHeader, patient, labOrders, provDiag, advice.isBilingual);
      const filename = `Lab_Orders_${sanitizeName(patient.fullName)}_${patient.visitDate}.pdf`;
      doc.save(filename);
    } finally {
      setLoadingPdf(null);
    }
  };

  const handlePreviewPdf = async (type: 'casesheet' | 'prescription' | 'labs') => {
    await beforeDownload();
    let doc;
    if (type === 'casesheet') {
      doc = generateCaseSheetPdf(doctorHeader, patient, clinical, medications, labOrders, advice);
    } else if (type === 'prescription') {
      doc = generatePrescriptionSlipPdf(doctorHeader, patient, medications, advice);
    } else {
      if (labOrders.length === 0) return;
      const provDiag = [
        ...(clinical.workingDiagnosis.selected || []),
        clinical.workingDiagnosis.others,
      ].filter(Boolean).join('; ');
      doc = generateLabOrdersPdf(doctorHeader, patient, labOrders, provDiag, advice.isBilingual);
    }
    const blobUrl = doc.output('bloburl');
    window.open(blobUrl, '_blank');
  };

  return (
    <div className="sticky bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-lg px-4 py-3">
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

        {/* 3 PDF Generation Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* 1. Outpatient Consultation Record PDF */}
          <div className="inline-flex rounded-xl shadow-xs">
            <button
              type="button"
              onClick={handleDownloadCaseSheet}
              disabled={loadingPdf !== null}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200/90 rounded-l-xl transition-colors border border-r-0 border-slate-300"
              title="Download Outpatient Consultation Record PDF"
            >
              {loadingPdf === 'casesheet' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#013c44]" />
              ) : (
                <FileText className="w-3.5 h-3.5 text-[#013c44]" />
              )}
              <span>Consultation Record</span>
              <Download className="w-3 h-3 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => handlePreviewPdf('casesheet')}
              className="p-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-r-xl border border-slate-300"
              title="Preview Consultation Record in Browser"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 2. Prescription Slip (Rx) PDF */}
          <div className="inline-flex rounded-xl shadow-xs">
            <button
              type="button"
              onClick={handleDownloadPrescription}
              disabled={loadingPdf !== null}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#013c44] hover:bg-[#024f5a] rounded-l-xl transition-colors border border-r-0 border-[#013c44]"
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
              className="p-2 text-white bg-[#024f5a] hover:bg-[#035f6d] rounded-r-xl border border-[#024f5a]"
              title="Preview Prescription Slip in Browser"
            >
              <Eye className="w-3.5 h-3.5" />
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
              }`}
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
              disabled={labOrders.length === 0}
              className={`p-2 rounded-r-xl border ${
                labOrders.length > 0
                  ? 'text-slate-600 bg-slate-100 hover:bg-slate-200 border-slate-300'
                  : 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed'
              }`}
              title="Preview Lab Orders"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
