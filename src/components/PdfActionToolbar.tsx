import React, { useState } from 'react';
import { FileText, Pill, FlaskConical, Download, Eye, Loader2, CheckCircle2 } from 'lucide-react';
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
    // Automatically save patient to phone lookup database upon generation
    if (patient.fullName && patient.phoneNumber) {
      await savePatientToCache(patient);
    }
  };

  const handleDownloadCaseSheet = async () => {
    setLoadingPdf('casesheet');
    try {
      await beforeDownload();
      const doc = generateCaseSheetPdf(doctorHeader, patient, clinical, medications, labOrders, advice);
      const filename = `OPD_CaseSheet_${sanitizeName(patient.fullName)}_${patient.visitDate}.pdf`;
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

      const doc = generateLabOrdersPdf(doctorHeader, patient, labOrders, provDiag);
      const filename = `Lab_Requisition_${sanitizeName(patient.fullName)}_${patient.visitDate}.pdf`;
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
      doc = generateLabOrdersPdf(doctorHeader, patient, labOrders, provDiag);
    }
    const blobUrl = doc.output('bloburl');
    window.open(blobUrl, '_blank');
  };

  return (
    <div className="sticky bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-lg px-4 py-3.5">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Left summary pill */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-700">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Ready to Print / Export A4 PDFs:</span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-800 font-semibold border border-sky-100">
              {clinical.chiefComplaints.length} Complaints
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-semibold border border-emerald-100">
              {medications.length} Meds
            </span>
            <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-800 font-semibold border border-purple-100">
              {labOrders.length} Labs
            </span>
          </div>
        </div>

        {/* 3 PDF Generation Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* 1. OPD Case Sheet PDF */}
          <div className="inline-flex rounded-xl shadow-xs">
            <button
              type="button"
              onClick={handleDownloadCaseSheet}
              disabled={loadingPdf !== null}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200/90 rounded-l-xl transition-colors border border-r-0 border-slate-300"
              title="Download OPD Clinical Case Sheet PDF"
            >
              {loadingPdf === 'casesheet' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600" />
              ) : (
                <FileText className="w-3.5 h-3.5 text-sky-600" />
              )}
              <span>Case Sheet (A4)</span>
              <Download className="w-3 h-3 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => handlePreviewPdf('casesheet')}
              className="p-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-r-xl border border-slate-300"
              title="Preview Case Sheet"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 2. Prescription Slip (Rx) PDF */}
          <div className="inline-flex rounded-xl shadow-sm shadow-sky-600/20">
            <button
              type="button"
              onClick={handleDownloadPrescription}
              disabled={loadingPdf !== null}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-l-xl transition-colors border border-r-0 border-sky-600"
              title="Download Medico-Legal Prescription Slip (Rx)"
            >
              {loadingPdf === 'prescription' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
              ) : (
                <Pill className="w-3.5 h-3.5" />
              )}
              <span>Prescription Slip (A4)</span>
              <Download className="w-3 h-3 text-sky-200" />
            </button>
            <button
              type="button"
              onClick={() => handlePreviewPdf('prescription')}
              className="p-2 text-white bg-sky-700 hover:bg-sky-800 rounded-r-xl border border-sky-700"
              title="Preview Prescription Slip"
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
                  ? 'bg-purple-600 text-white hover:bg-purple-700 border-purple-600 shadow-sm shadow-purple-600/20'
                  : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
              }`}
              title={labOrders.length > 0 ? 'Download Lab Orders PDF' : 'Add at least 1 lab test to generate Lab Orders sheet'}
            >
              {loadingPdf === 'labs' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
              ) : (
                <FlaskConical className="w-3.5 h-3.5" />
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
                  ? 'text-white bg-purple-700 hover:bg-purple-800 border-purple-700'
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
