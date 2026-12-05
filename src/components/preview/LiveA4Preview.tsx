import React, { useState, useRef, useEffect } from 'react';
import {
  FileText,
  Image as ImageIcon,
  Pill,
  FlaskConical,
  Download,
  Printer,
  Maximize2,
  Minimize2,
  ZoomIn,
  Loader2,
  CheckCircle2,
  Share2,
  MessageCircle,
} from 'lucide-react';
import { DoctorHeader } from '../../types/doctor';
import { PatientDetails } from '../../types/patient';
import { ClinicalWorkflowState } from '../../types/clinical';
import { MedicationItem } from '../../types/prescription';
import { LabOrderItem } from '../../types/labs';
import { AdviceDetails } from '../../types';
import { A4DocumentTemplate, A4DocType } from './A4DocumentTemplate';
import { exportA4Document, exportA4DocumentToPng } from '../../utils/pdf/htmlPdfExport';
import { formatDisplayTime, normalizeTime24WithSeconds } from '../../utils/age';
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

  const [docHeight, setDocHeight] = useState<number>(1123);

  // Measure authentic document height to scale wrapper accurately
  useEffect(() => {
    const el = docRef.current;
    if (!el) return;
    const updateDocHeight = () => {
      if (docRef.current) {
        setDocHeight(docRef.current.offsetHeight || 1123);
      }
    };
    updateDocHeight();
    const observer = new ResizeObserver(updateDocHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [activeTab, clinical, medications, labOrders, advice, patient]);

  // Dynamically compute scale factor when zoomMode is 'fit' and observe container resizing
  useEffect(() => {
    const updateScale = () => {
      if (!containerRef.current) return;
      if (zoomMode === '100%') {
        setScaleFactor(1);
      } else {
        const containerWidth = containerRef.current.clientWidth - 32; // padding
        const a4WidthPx = 794;
        const calculated = Math.max(0.35, Math.min(1.0, containerWidth / a4WidthPx));
        setScaleFactor(calculated);
      }
    };

    updateScale();
    const container = containerRef.current;
    if (container) {
      const observer = new ResizeObserver(updateScale);
      observer.observe(container);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [zoomMode]);

  const [isSharing, setIsSharing] = useState(false);
  const [shareSuccess, setShareSuccess] = useState(false);

  const getDocPrefixAndTitle = () => {
    switch (activeTab) {
      case 'prescription':
        return { prefix: 'Prescription_Rx', title: 'PRESCRIPTION SLIP' };
      case 'labs':
        return { prefix: 'Lab_Orders', title: 'LAB ORDERS' };
      case 'record':
      default:
        return { prefix: 'OPD_Visit_Sheet', title: 'OPD VISIT SHEET' };
    }
  };

  const handleDownloadPdf = async () => {
    setIsExporting(true);
    setExportSuccess(false);
    try {
      const visitPatient = { ...patient, visitTime: normalizeTime24WithSeconds(patient.visitTime) };
      if (visitPatient.fullName && visitPatient.phoneNumber) {
        await savePatientToCache(visitPatient);
      }
      const safeName = (patient.fullName || 'Patient').replace(/[^a-zA-Z0-9]/g, '_');
      const dateStr = patient.visitDate || new Date().toISOString().split('T')[0];
      const { prefix } = getDocPrefixAndTitle();
      const filename = `${prefix}_${safeName}_${dateStr}.pdf`;

      // Export using unscaled high-definition pipeline (scale: 3, lossless PNG)
      await exportA4Document({
        type: activeTab,
        doctorHeader,
        patient: visitPatient,
        clinical,
        medications,
        labOrders,
        advice,
        filename,
      });
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to export PDF:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const [isExportingPng, setIsExportingPng] = useState(false);

  // On sharing, strictly send the OPD Visit Sheet as requested
  const handleShare = async () => {
    setIsSharing(true);
    setShareSuccess(false);
    try {
      const visitPatient = { ...patient, visitTime: normalizeTime24WithSeconds(patient.visitTime) };
      if (visitPatient.fullName && visitPatient.phoneNumber) {
        await savePatientToCache(visitPatient);
      }
      const safeName = (patient.fullName || 'Patient').replace(/[^a-zA-Z0-9]/g, '_');
      const dateStr = patient.visitDate || new Date().toISOString().split('T')[0];
      const filename = `OPD_Visit_Sheet_${safeName}_${dateStr}.pdf`;

      // Strictly generate OPD Visit Sheet ('record') for sharing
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
      // 1. Try Native Web Share API with PDF file
      if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare) {
        try {
          const blob = pdf.output('blob');
          const file = new File([blob], filename, { type: 'application/pdf' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: `${patient.fullName || 'Patient'} - OPD Visit Sheet`,
              text: `OPD Consultation Document for ${patient.fullName || 'Patient'}`,
              files: [file],
            });
            fileShared = true;
            setShareSuccess(true);
            setTimeout(() => setShareSuccess(false), 3000);
          }
        } catch (shareErr: any) {
          if (shareErr.name === 'AbortError') {
            return;
          }
        }
      }

      // 2. If native share sheet is unavailable, download PDF and open WhatsApp
      if (!fileShared) {
        pdf.save(filename);
        openWhatsAppSummary();
        setShareSuccess(true);
        setTimeout(() => setShareSuccess(false), 3000);
      }
    } catch (err) {
      console.error('Share failed:', err);
    } finally {
      setIsSharing(false);
    }
  };

  // Strictly compose the comprehensive OPD Visit Sheet for WhatsApp sharing
  const openWhatsAppSummary = () => {
    const rawPhone = (patient.phoneNumber || '').replace(/[^0-9]/g, '');
    const phone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;

    const lines = [
      `*${doctorHeader.clinicName || 'OPD CLINICAL CARE'}*`,
      `*Doctor:* ${doctorHeader.doctorName || 'Doctor'} (${doctorHeader.qualifications || 'MBBS'})`,
      `*Document:* OPD VISIT SHEET`,
      `*Date:* ${patient.visitDate || new Date().toISOString().split('T')[0]}`,
      patient.visitTime ? `*Time:* ${formatDisplayTime(patient.visitTime)}` : '',
      `-----------------------------`,
      `*Patient:* ${patient.fullName || 'Patient'} | UHID: ${patient.uhid || 'N/A'}`,
      patient.age ? `*Age/Sex:* ${patient.age.includes('Y') || patient.age.includes('M') || patient.age.includes('D') ? patient.age : `${patient.age} Y`} / ${patient.sex || ''}${patient.sex === 'Female' && patient.lmp ? ` (LMP: ${patient.lmp})` : ''}` : '',
      patient.occupation ? `*Occupation:* ${patient.occupation}` : '',
      clinical.workingDiagnosis?.selected?.length ? `*Diagnosis:* ${clinical.workingDiagnosis.selected.join(', ')}` : '',
    ].filter(Boolean);

    if (clinical.chiefComplaints.length > 0) {
      lines.push(`\n*CHIEF COMPLAINTS:*`);
      clinical.chiefComplaints.forEach((c) => {
        const hopi = clinical.microHopi ? clinical.microHopi[c.name] : undefined;
        const details = [hopi?.duration, hopi?.onsetCourse].filter(Boolean).join(', ');
        lines.push(`• ${c.name}${details ? ` (${details})` : ''}`);
      });
    }

    if (medications.length > 0) {
      lines.push(`\n*PRESCRIBED MEDICINES:*`);
      medications.forEach((m) => {
        const brandStr = m.brandName ? ` [${m.brandName.toUpperCase()}]` : '';
        lines.push(`• *${m.genericName.toUpperCase()}*${brandStr} - ${m.frequency} (${m.duration})`);
      });
    }

    if (labOrders.length > 0) {
      lines.push(`\n*ORDERED LAB TESTS:*`);
      labOrders.forEach((l) => {
        lines.push(`• ${l.testName} (${l.department})`);
      });
    }

    if (advice.followUp) {
      lines.push(`\n*FOLLOW-UP:* ${advice.followUp}`);
    }

    const message = lines.join('\n');
    const waUrl = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank');
  };

  const handleDownloadPng = async () => {
    setIsExportingPng(true);
    try {
      const visitPatient = { ...patient, visitTime: normalizeTime24WithSeconds(patient.visitTime) };
      if (visitPatient.fullName && visitPatient.phoneNumber) {
        await savePatientToCache(visitPatient);
      }
      const safeName = (patient.fullName || 'Patient').replace(/[^a-zA-Z0-9]/g, '_');
      const dateStr = patient.visitDate || new Date().toISOString().split('T')[0];
      const { prefix } = getDocPrefixAndTitle();
      const filename = `${prefix}_${safeName}_${dateStr}.png`;

      const result = await exportA4DocumentToPng({
        type: activeTab,
        doctorHeader,
        patient: visitPatient,
        clinical,
        medications,
        labOrders,
        advice,
      });

      const link = document.createElement('a');
      link.href = result.dataUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Failed to export PNG:', err);
    } finally {
      setIsExportingPng(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col h-full bg-slate-100/90 rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
      {/* Top Preview Control Bar */}
      <div className="no-print bg-white px-3.5 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
        {/* Document Navigation Tabs */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
          {/* Tab 1: Consultation Record */}
          <button
            type="button"
            onClick={() => setActiveTab('record')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'record'
                ? 'bg-[#3730a3] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>OPD Visit Sheet</span>
          </button>

          {/* Tab 2: Prescription */}
          <button
            type="button"
            onClick={() => setActiveTab('prescription')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'prescription'
                ? 'bg-[#3730a3] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Pill className="w-3.5 h-3.5" />
            <span>Prescription</span>
            {medications.length > 0 && (
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeTab === 'prescription' ? 'bg-white text-[#3730a3]' : 'bg-slate-200 text-slate-700 font-bold'}`}>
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
                  ? 'bg-[#3730a3] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Labs</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeTab === 'labs' ? 'bg-white text-[#3730a3]' : 'bg-[#e0e7ff] text-[#3730a3] font-bold'}`}>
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
                zoomMode === 'fit' ? 'bg-white text-[#3730a3] shadow-2xs font-bold' : 'hover:text-slate-900'
              }`}
            >
              Fit
            </button>
            <button
              type="button"
              onClick={() => setZoomMode('100%')}
              className={`px-2 py-1 rounded-md transition-colors ${
                zoomMode === '100%' ? 'bg-white text-[#3730a3] shadow-2xs font-bold' : 'hover:text-slate-900'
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
            title="Print Document via Browser (Vector A4)"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>

          {/* WhatsApp Direct Share */}
          <button
            type="button"
            onClick={openWhatsAppSummary}
            className="flex items-center gap-1 p-1.5 px-2 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition-colors text-xs font-semibold"
            title="Share Summary to Patient via WhatsApp"
          >
            <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden sm:inline">WhatsApp</span>
          </button>

          {/* Share PDF Button */}
          <button
            type="button"
            onClick={handleShare}
            disabled={isSharing || isExporting}
            className="flex items-center gap-1 p-1.5 px-2.5 rounded-lg border border-[#818cf8]/40 bg-[#eef2ff] text-[#3730a3] hover:bg-[#e0e7ff] transition-colors text-xs font-bold disabled:opacity-50"
            title="Share PDF via Native Share / WhatsApp"
          >
            {isSharing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#3730a3]" />
            ) : shareSuccess ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Share2 className="w-3.5 h-3.5 text-[#3730a3]" />
            )}
            <span>{isSharing ? 'Sharing...' : shareSuccess ? 'Shared' : 'Share'}</span>
          </button>

          {/* Save PNG Button */}
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={isExportingPng || isExporting || isSharing}
            className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 transition-colors text-xs font-semibold disabled:opacity-50"
            title="Download Crystal-Clear 300 DPI PNG Image"
          >
            {isExportingPng ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#3730a3]" />
            ) : (
              <ImageIcon className="w-3.5 h-3.5 text-slate-600" />
            )}
            <span>PNG</span>
          </button>

          {/* Export PDF Button */}
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isExporting || isSharing || isExportingPng}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#013c44] hover:bg-[#024f5a] transition-all shadow-xs disabled:opacity-50"
            title="Download High-Definition A4 PDF (Converted from PNG)"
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
            width: zoomMode === 'fit' ? `${Math.ceil(794 * scaleFactor)}px` : '794px',
            height: zoomMode === 'fit' ? `${Math.ceil(docHeight * scaleFactor)}px` : 'auto',
            position: 'relative',
            flexShrink: 0,
          }}
        >
          <div
            style={{
              width: '794px',
              transform: `scale(${scaleFactor})`,
              transformOrigin: 'top left',
              transition: 'transform 0.15s ease-out',
              position: zoomMode === 'fit' ? 'absolute' : 'relative',
              top: 0,
              left: 0,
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
    </div>
  );
};
