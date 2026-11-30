import React, { useState, useRef, useEffect } from 'react';
import {
  FileText,
  Pill,
  FlaskConical,
  Download,
  Printer,
  Maximize2,
  Minimize2,
  ZoomIn,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { DoctorHeader } from '../../types/doctor';
import { PatientDetails } from '../../types/patient';
import { ClinicalWorkflowState } from '../../types/clinical';
import { MedicationItem } from '../../types/prescription';
import { LabOrderItem } from '../../types/labs';
import { AdviceDetails } from '../../types';
import { A4DocumentTemplate, A4DocType } from './A4DocumentTemplate';
import { exportHtmlToPdf } from '../../utils/pdf/htmlPdfExport';
import { savePatientToCache } from '../../utils/storage';

interface LiveA4PreviewProps {
  doctorHeader: DoctorHeader;
  patient: PatientDetails;
  clinical: ClinicalWorkflowState;
  medications: MedicationItem[];
  labOrders: LabOrderItem[];
  advice: AdviceDetails;
}

export const LiveA4Preview: React.FC<LiveA4PreviewProps> = ({
  doctorHeader,
  patient,
  clinical,
  medications,
  labOrders,
  advice,
}) => {
  const [activeTab, setActiveTab] = useState<A4DocType>('record');
  const [zoomMode, setZoomMode] = useState<'fit' | '100%'>('fit');
  const [scaleFactor, setScaleFactor] = useState(0.58);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const docRef = useRef<HTMLDivElement>(null);

  const hasLabs = labOrders.length > 0;

  // If activeTab is labs but there are no labs, default to record
  useEffect(() => {
    if (activeTab === 'labs' && !hasLabs) {
      setActiveTab('record');
    }
  }, [hasLabs, activeTab]);

  // Dynamically compute scale factor when zoomMode is 'fit'
  useEffect(() => {
    const updateScale = () => {
      if (!containerRef.current) return;
      if (zoomMode === '100%') {
        setScaleFactor(1);
      } else {
        const containerWidth = containerRef.current.clientWidth - 32; // padding
        // 210mm in pixels at ~96 DPI is approx 794px
        const a4WidthPx = 794;
        const calculated = Math.max(0.35, Math.min(0.95, containerWidth / a4WidthPx));
        setScaleFactor(calculated);
      }
    };

    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [zoomMode]);

  const handleDownloadPdf = async () => {
    if (!docRef.current) return;
    setIsExporting(true);
    setExportSuccess(false);
    try {
      if (patient.fullName && patient.phoneNumber) {
        await savePatientToCache(patient);
      }
      const safeName = (patient.fullName || 'Patient').replace(/[^a-zA-Z0-9]/g, '_');
      const dateStr = patient.visitDate || new Date().toISOString().split('T')[0];
      const prefix =
        activeTab === 'record'
          ? 'Consultation_Record'
          : activeTab === 'prescription'
          ? 'Prescription_Rx'
          : 'Lab_Orders';
      const filename = `${prefix}_${safeName}_${dateStr}.pdf`;

      await exportHtmlToPdf(docRef.current, filename);
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to export PDF:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col h-full bg-slate-100/90 rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
      {/* Top Preview Control Bar */}
      <div className="bg-white px-3.5 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
        {/* Document Navigation Tabs */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
          {/* Tab 1: Consultation Record */}
          <button
            type="button"
            onClick={() => setActiveTab('record')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'record'
                ? 'bg-[#013c44] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Consultation Record</span>
          </button>

          {/* Tab 2: Prescription */}
          <button
            type="button"
            onClick={() => setActiveTab('prescription')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'prescription'
                ? 'bg-[#013c44] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Pill className="w-3.5 h-3.5" />
            <span>Prescription</span>
            {medications.length > 0 && (
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeTab === 'prescription' ? 'bg-white text-[#013c44]' : 'bg-slate-200 text-slate-700 font-bold'}`}>
                {medications.length}
              </span>
            )}
          </button>

          {/* Tab 3: Labs (shown when tests exist) */}
          {hasLabs && (
            <button
              type="button"
              onClick={() => setActiveTab('labs')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'labs'
                  ? 'bg-[#013c44] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Labs</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeTab === 'labs' ? 'bg-white text-[#013c44]' : 'bg-[#e0f2f5] text-[#013c44] font-bold'}`}>
                {labOrders.length}
              </span>
            </button>
          )}
        </div>

        {/* Zoom & Action Controls */}
        <div className="flex items-center gap-1.5">
          {/* Zoom Toggle */}
          <div className="flex items-center bg-slate-100 rounded-lg p-0.5 text-[11px] font-semibold text-slate-700">
            <button
              type="button"
              onClick={() => setZoomMode('fit')}
              className={`px-2 py-1 rounded-md transition-colors ${
                zoomMode === 'fit' ? 'bg-white text-[#013c44] shadow-2xs font-bold' : 'hover:text-slate-900'
              }`}
            >
              Fit
            </button>
            <button
              type="button"
              onClick={() => setZoomMode('100%')}
              className={`px-2 py-1 rounded-md transition-colors ${
                zoomMode === '100%' ? 'bg-white text-[#013c44] shadow-2xs font-bold' : 'hover:text-slate-900'
              }`}
            >
              100%
            </button>
          </div>

          {/* Print Button */}
          <button
            type="button"
            onClick={handlePrint}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
            title="Print Document"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>

          {/* Export PDF Button */}
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isExporting}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#013c44] hover:bg-[#024f5a] transition-all shadow-xs disabled:opacity-50"
          >
            {isExporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : exportSuccess ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
            ) : (
              <Download className="w-3.5 h-3.5 text-[#4ba09f]" />
            )}
            <span>{isExporting ? 'Exporting...' : exportSuccess ? 'Downloaded' : 'Export PDF'}</span>
          </button>
        </div>
      </div>

      {/* A4 Paper Canvas Viewport */}
      <div
        ref={containerRef}
        className="flex-1 p-4 overflow-y-auto overflow-x-auto flex justify-center items-start bg-slate-200/60"
        style={{ minHeight: '620px' }}
      >
        <div
          style={{
            transform: `scale(${scaleFactor})`,
            transformOrigin: 'top center',
            transition: 'transform 0.15s ease-out',
            marginBottom: zoomMode === 'fit' ? `${(1 - scaleFactor) * -297 * 3.779}px` : '0px',
          }}
          className="shadow-xl rounded-sm transition-transform"
        >
          <div ref={docRef}>
            <A4DocumentTemplate
              type={activeTab}
              doctorHeader={doctorHeader}
              patient={patient}
              clinical={clinical}
              medications={medications}
              labOrders={labOrders}
              advice={advice}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
