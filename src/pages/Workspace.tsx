import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Languages, Users, Settings2, FileText, Eye } from 'lucide-react';
import { DoctorSettingsModal } from '../components/DoctorSettingsModal';
import { PatientLookupModal } from '../components/PatientLookupModal';
import { PatientSection } from '../components/PatientSection';
import { SymptomsSection } from '../components/SymptomsSection';
import { MicroHopiSection } from '../components/MicroHopiSection';
import { PertinentHistorySection } from '../components/PertinentHistorySection';
import { AdditionalClinicalSection } from '../components/AdditionalClinicalSection';
import { PrescriptionSection } from '../components/PrescriptionSection';
import { LabOrdersSection } from '../components/LabOrdersSection';
import { AdviceSection } from '../components/AdviceSection';
import { RemarksSection } from '../components/RemarksSection';
import { PdfActionToolbar } from '../components/PdfActionToolbar';
import { LiveA4Preview } from '../components/preview/LiveA4Preview';
import { AmbientScribePanel } from '../components/AmbientScribePanel';
import { applyScribeVisit } from '../scribe/apply';
import type { ScribeVisit } from '../scribe/types';

import { DoctorHeader, DEFAULT_DOCTOR_HEADER } from '../types/doctor';
import { PatientDetails, PatientRecord } from '../types/patient';
import { ClinicalWorkflowState, ChiefComplaintItem, MicroHopi } from '../types/clinical';
import { MedicationItem } from '../types/prescription';
import { LabOrderItem, LabDepartment } from '../types/labs';
import { AdviceDetails } from '../types';
import { loadDoctorHeader, persistDoctorHeader, generateNextUhid } from '../utils/storage';
import { getCurrentTime24 } from '../utils/age';
import { setVisitSnapshot } from '../utils/visits';
import { useAuth } from '../auth/AuthProvider';
import { applyRegionalFont, getRegionalLanguage } from '../data/regionalLanguages';

export default function Workspace() {
  const { user, profile, isAdmin, refreshProfile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  // 1. Doctor Header State
  const [doctorHeader, setDoctorHeader] = useState<DoctorHeader>(DEFAULT_DOCTOR_HEADER);
  const [isDoctorModalOpen, setIsDoctorModalOpen] = useState(false);
  const [isPatientModalOpen, setIsPatientModalOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<'form' | 'preview'>('form');

  useEffect(() => {
    setDoctorHeader(loadDoctorHeader());
  }, []);


  const handleSaveDoctorHeader = (newHeader: DoctorHeader) => {
    setDoctorHeader(newHeader);
    // Keep the letterhead with the doctor's account so it follows them to the app
    persistDoctorHeader(newHeader, user?.id).then(() => refreshProfile());
  };

  // Open the clinic header editor when arriving from Settings
  useEffect(() => {
    const st = location.state as { openClinicHeader?: boolean } | null;
    if (st?.openClinicHeader) {
      setIsDoctorModalOpen(true);
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  // 2. Patient Details State with auto-generated UHID
  const createNewPatient = (): PatientDetails => ({
    fullName: '',
    uhid: generateNextUhid(),
    dob: '',
    age: '',
    sex: '',
    isPregnant: 'No',
    lmp: '',
    llmp: '',
    edd: '',
    sedd: '',
    occupation: '',
    phoneNumber: '',
    address: '',
    visitDate: new Date().toISOString().split('T')[0],
    visitTime: getCurrentTime24(),
    visitType: 'New',
    knownAllergies: 'NKDA',
  });

  const [patient, setPatient] = useState<PatientDetails>(createNewPatient);

  // 3. Clinical Workflow State
  const initialClinical: ClinicalWorkflowState = {
    chiefComplaints: [],
    customComplaintInput: '',
    microHopi: {},
    pertinentHistory: {},
    customPertinentItems: [],
    pastHistory: { selected: [], others: '' },
    familyHistory: { selected: [], note: '', others: '' },
    vitalsAndExam: {
      bp: '',
      pulse: '',
      temp: '',
      tempUnit: '°F',
      spo2: '',
      rr: '',
      weight: '',
      height: '',
      bmi: '',
      generalExamStatus: 'Normal',
      generalExamNotes: '',
      cvs: '',
      rs: '',
      pa: '',
      cns: '',
      examOthers: '',
    },
    workingDiagnosis: { selected: [], others: '' },
    remarks: {
      title: "Doctor's Remarks",
      content: '',
      placement: 'after_diagnosis',
    },
  };
  const [clinical, setClinical] = useState<ClinicalWorkflowState>(initialClinical);

  // 4. Medications State
  const [medications, setMedications] = useState<MedicationItem[]>([]);

  // 5. Lab Orders State
  const [labOrders, setLabOrders] = useState<LabOrderItem[]>([]);

  // 6. Advice & Language Mode State
  const [advice, setAdvice] = useState<AdviceDetails>({
    isBilingual: true, // Default to Bilingual (English + pure Devanagari Hindi)
    generalAdvice: [], // Removed autoselection per user request
    customAdvice: '',
    redFlags: [], // Removed autoselection per user request
    customRedFlags: '',
    followUp: 'Review after 3 days, or SOS if symptoms worsen',
  });

  const regionalLang = getRegionalLanguage(doctorHeader.regionalLanguage);
  const showBilingual = advice.isBilingual && regionalLang !== null;
  useEffect(() => {
    applyRegionalFont(doctorHeader.regionalLanguage);
  }, [doctorHeader.regionalLanguage]);

  // Complaint toggles
  const handleToggleComplaint = (complaintName: string) => {
    const exists = clinical.chiefComplaints.some(
      (c) => c.name.toLowerCase() === complaintName.toLowerCase()
    );

    if (exists) {
      setClinical((prev) => ({
        ...prev,
        chiefComplaints: prev.chiefComplaints.filter(
          (c) => c.name.toLowerCase() !== complaintName.toLowerCase()
        ),
      }));
    } else {
      const newComplaint: ChiefComplaintItem = {
        id: `cc_${Date.now()}_${Math.random()}`,
        name: complaintName,
      };
      setClinical((prev) => ({
        ...prev,
        chiefComplaints: [...prev.chiefComplaints, newComplaint],
        microHopi: {
          ...prev.microHopi,
          [complaintName]: {
            complaintName,
            duration: '',
            onsetCourse: '',
            aggravating: '',
            relieving: '',
            others: '',
          },
        },
      }));
    }
  };

  const handleAddCustomComplaint = (name: string) => {
    if (!name.trim()) return;
    const exists = clinical.chiefComplaints.some(
      (c) => c.name.toLowerCase() === name.toLowerCase()
    );
    if (!exists) {
      const newComplaint: ChiefComplaintItem = {
        id: `cc_${Date.now()}`,
        name: name.trim(),
        isCustom: true,
      };
      setClinical((prev) => ({
        ...prev,
        chiefComplaints: [...prev.chiefComplaints, newComplaint],
        microHopi: {
          ...prev.microHopi,
          [name.trim()]: {
            complaintName: name.trim(),
            duration: '',
            onsetCourse: '',
            aggravating: '',
            relieving: '',
            others: '',
          },
        },
      }));
    }
  };

  const handleRemoveComplaint = (name: string) => {
    setClinical((prev) => ({
      ...prev,
      chiefComplaints: prev.chiefComplaints.filter((c) => c.name !== name),
    }));
  };

  const handleChangeHopi = (complaintName: string, field: keyof MicroHopi, value: string) => {
    setClinical((prev) => ({
      ...prev,
      microHopi: {
        ...prev.microHopi,
        [complaintName]: {
          ...(prev.microHopi[complaintName] || {
            complaintName,
            duration: '',
            onsetCourse: '',
            aggravating: '',
            relieving: '',
            others: '',
          }),
          [field]: value,
        },
      },
    }));
  };

  const handleTogglePertinent = (itemLabel: string, status: 'yes' | 'no' | 'unspecified') => {
    setClinical((prev) => ({
      ...prev,
      pertinentHistory: {
        ...prev.pertinentHistory,
        [itemLabel]: status,
      },
    }));
  };

  const handleAddCustomPertinent = (label: string) => {
    if (!label.trim()) return;
    setClinical((prev) => ({
      ...prev,
      customPertinentItems: [...prev.customPertinentItems, label.trim()],
    }));
  };

  // Medication handlers
  const handleAddMedication = (med: MedicationItem) => {
    setMedications((prev) => [...prev, med]);
  };

  const handleUpdateMedication = (id: string, updated: Partial<MedicationItem>) => {
    setMedications((prev) => prev.map((m) => (m.id === id ? { ...m, ...updated } : m)));
  };

  const handleRemoveMedication = (id: string) => {
    setMedications((prev) => prev.filter((m) => m.id !== id));
  };

  // Lab handlers
  const handleAddLabOrder = (order: LabOrderItem) => {
    setLabOrders((prev) => [...prev, order]);
  };

  const handleRemoveLabOrder = (id: string) => {
    setLabOrders((prev) => prev.filter((l) => l.id !== id));
  };

  const handleToggleLabTest = (dept: LabDepartment, category: string, testName: string) => {
    const exists = labOrders.some((l) => l.testName.toLowerCase() === testName.toLowerCase());
    if (exists) {
      setLabOrders((prev) => prev.filter((l) => l.testName.toLowerCase() !== testName.toLowerCase()));
    } else {
      setLabOrders((prev) => [
        ...prev,
        {
          id: `lab_${Date.now()}_${Math.random()}`,
          department: dept,
          category,
          testName,
        },
      ]);
    }
  };

  // Keep the analytics snapshot current (used when a PDF is generated)
  useEffect(() => {
    setVisitSnapshot({ clinical, medications, labOrders });
  }, [clinical, medications, labOrders]);

  // AI scribe: always merge into the latest sheet; remember what it already filled
  const formRef = useRef({ patient, clinical, medications, labOrders, advice });
  formRef.current = { patient, clinical, medications, labOrders, advice };
  const scribeApplied = useRef<Set<string>>(new Set());
  const [scribeKey, setScribeKey] = useState(0);

  const handleScribeVisit = (visit: ScribeVisit): string[] => {
    const { form, changes } = applyScribeVisit(formRef.current, visit, scribeApplied.current);
    if (changes.length) {
      formRef.current = form;
      setPatient(form.patient);
      setClinical(form.clinical);
      setMedications(form.medications);
      setLabOrders(form.labOrders);
      setAdvice(form.advice);
    }
    return changes;
  };

  // Clear / Reset patient form
  const handleClearPatientForm = () => {
    if (window.confirm('Start a new OPD consultation? (Current form entries will be reset)')) {
      setPatient(createNewPatient());
      setClinical(initialClinical);
      setMedications([]);
      setLabOrders([]);
      scribeApplied.current = new Set();
      setScribeKey((k) => k + 1);
    }
  };

  const handleSelectFromLookup = (selected: PatientRecord) => {
    setPatient({
      ...selected,
      isPregnant: selected.isPregnant || 'No',
      lmp: selected.lmp || '',
      llmp: selected.llmp || '',
      edd: selected.edd || '',
      sedd: selected.sedd || '',
      visitDate: new Date().toISOString().split('T')[0],
      visitTime: getCurrentTime24(),
      visitType: 'Follow-up',
    });
  };

  // Patient picked on the Patients page
  useEffect(() => {
    const st = location.state as { patient?: PatientRecord } | null;
    if (st?.patient) {
      handleSelectFromLookup(st.patient);
      setMobileTab('form');
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  // "New Visit" from the app shell
  useEffect(() => {
    const onNew = () => handleClearPatientForm();
    window.addEventListener('opd:new-visit', onNew);
    return () => window.removeEventListener('opd:new-visit', onNew);
  });

  return (
    <div className="flex flex-col">
      <div>
        {/* Workspace toolbar: language, patient history, clinic header */}
        <div className="no-print px-4 sm:px-6 lg:px-8 pt-4 lg:pt-5">
          <div className="max-w-[1600px] mx-auto grid grid-cols-3 sm:flex sm:items-center gap-2">
            <button
              type="button"
              onClick={() =>
                regionalLang
                  ? setAdvice((prev) => ({ ...prev, isBilingual: !prev.isBilingual }))
                  : navigate('/settings')
              }
              className={`inline-flex items-center justify-center gap-1.5 h-10 sm:h-9 px-2 sm:px-3 min-w-0 rounded-xl text-xs font-semibold border transition-colors ${
                showBilingual
                  ? 'bg-brand-50 text-brand-700 border-brand-100'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
              title="Toggle English only / English + your regional language (choose the language in Settings)"
            >
              <Languages className="w-4 h-4" />
              <span className="truncate"><span className="sm:hidden">{showBilingual ? `Eng + ${regionalLang!.native}` : 'English'}</span><span className="hidden sm:inline">{showBilingual ? `Bilingual (Eng + ${regionalLang!.native})` : 'English Only'}</span></span>
            </button>
            <button
              type="button"
              onClick={() => setIsPatientModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 h-10 sm:h-9 px-2 sm:px-3 min-w-0 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50"
            >
              <Users className="w-4 h-4 text-brand-600" />
              <span className="truncate"><span className="sm:hidden">History</span><span className="hidden sm:inline">Patient History</span></span>
            </button>
            <button
              type="button"
              onClick={() => setIsDoctorModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 h-10 sm:h-9 px-2 sm:px-3 min-w-0 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50"
            >
              <Settings2 className="w-4 h-4 text-brand-600" />
              <span className="truncate"><span className="sm:hidden">Header</span><span className="hidden sm:inline">Clinic Header</span></span>
            </button>
          </div>
        </div>

        {/* Form / A4 Preview switch for screens below XL (fixed under the top bar) */}
        <div className="no-print xl:hidden sticky top-[calc(var(--topbar-h)+var(--safe-top))] lg:top-[104px] z-20 bg-canvas/95 backdrop-blur px-4 sm:px-6 py-3">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white border border-slate-200 shadow-sm max-w-md mx-auto">
            <button
              type="button"
              onClick={() => setMobileTab('form')}
              className={`inline-flex items-center justify-center gap-1.5 h-9 rounded-lg text-sm font-semibold transition-all ${
                mobileTab === 'form' ? 'bg-brand-700 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              <FileText className="w-4 h-4" />
              Form
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('preview')}
              className={`inline-flex items-center justify-center gap-1.5 h-9 rounded-lg text-sm font-semibold transition-all ${
                mobileTab === 'preview' ? 'bg-brand-700 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              <Eye className="w-4 h-4" />
              A4 Preview
            </button>
          </div>
        </div>

        {/* Main OPD Consultation Workspace: Responsive Side-by-Side on XL */}
        <main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-4 lg:py-5">
          <div className="xl:grid xl:grid-cols-12 xl:gap-6 items-start">
            {/* Left Column: Clinical Input Forms (7 of 12 columns) */}
            <div className={`no-print space-y-6 xl:col-span-7 ${mobileTab === 'preview' ? 'hidden xl:block' : 'block'}`}>
              {/* AI Scribe: listens to the consultation and fills the sheet */}
              <AmbientScribePanel key={scribeKey} onApply={handleScribeVisit} />

              {/* Section 1: Patient Particulars */}
              <PatientSection
                patient={patient}
                onChange={setPatient}
                onClear={handleClearPatientForm}
              />

              {/* Section 2: Chief Complaints & Smart Suggestions */}
              <SymptomsSection
                selectedComplaints={clinical.chiefComplaints}
                onToggleComplaint={handleToggleComplaint}
                onAddCustomComplaint={handleAddCustomComplaint}
                onRemoveComplaint={handleRemoveComplaint}
              />

              {/* Section 3: Concise Micro-HOPI */}
              <MicroHopiSection
                selectedComplaints={clinical.chiefComplaints}
                microHopiState={clinical.microHopi}
                onChangeHopi={handleChangeHopi}
              />

              {/* Section 4: Pertinent Positive & Negative History */}
              <PertinentHistorySection
                selectedComplaints={clinical.chiefComplaints}
                pertinentState={clinical.pertinentHistory}
                customPertinentItems={clinical.customPertinentItems}
                onTogglePertinent={handleTogglePertinent}
                onAddCustomItem={handleAddCustomPertinent}
              />

              {/* Section 5: Vitals, Examination, Clinical & Family History, Working Diagnosis */}
              <AdditionalClinicalSection
                pastHistory={clinical.pastHistory}
                onPastHistoryChange={(past) => setClinical((prev) => ({ ...prev, pastHistory: past }))}
                familyHistory={clinical.familyHistory}
                onFamilyHistoryChange={(fam) => setClinical((prev) => ({ ...prev, familyHistory: fam }))}
                vitalsAndExam={clinical.vitalsAndExam}
                onVitalsExamChange={(vitals) => setClinical((prev) => ({ ...prev, vitalsAndExam: vitals }))}
                workingDiagnosis={clinical.workingDiagnosis}
                onWorkingDiagnosisChange={(diag) => setClinical((prev) => ({ ...prev, workingDiagnosis: diag }))}
              />

              {/* Section 6: Prescription Entry */}
              <PrescriptionSection
                medications={medications}
                onAddMedication={handleAddMedication}
                onUpdateMedication={handleUpdateMedication}
                onRemoveMedication={handleRemoveMedication}
                isBilingual={advice.isBilingual}
                regionalLanguage={doctorHeader.regionalLanguage}
              />

              {/* Section 7: Lab Orders Catalogue */}
              <LabOrdersSection
                labOrders={labOrders}
                onAddLabOrder={handleAddLabOrder}
                onRemoveLabOrder={handleRemoveLabOrder}
                onToggleLabTest={handleToggleLabTest}
              />

              {/* Section 8: Advice, Red Flags & Bilingual Instructions */}
              <AdviceSection
                advice={advice}
                onChangeAdvice={setAdvice}
                regionalLanguage={doctorHeader.regionalLanguage}
              />

              {/* Section 9: Doctor's Custom Remarks & Placement */}
              <RemarksSection
                remarks={clinical.remarks}
                onChangeRemarks={(remarks) => setClinical((prev) => ({ ...prev, remarks }))}
              />
            </div>

            {/* Right Column: Docked Live A4 Preview (5 of 12 columns) */}
            <div
              className={`xl:col-span-5 xl:sticky xl:top-[120px] xl:self-start xl:h-[calc(100vh-200px)] ${
                mobileTab === 'form' ? 'hidden xl:block' : 'block'
              }`}
            >
              <LiveA4Preview
                doctorHeader={doctorHeader}
                patient={patient}
                clinical={clinical}
                medications={medications}
                labOrders={labOrders}
                advice={advice}
              />
            </div>
          </div>
        </main>
      </div>

      {/* Floating Bottom PDF Generation & Export Bar */}
      <PdfActionToolbar
        doctorHeader={doctorHeader}
        patient={patient}
        clinical={clinical}
        medications={medications}
        labOrders={labOrders}
        advice={advice}
      />

      {/* Modals */}
      <DoctorSettingsModal
        isOpen={isDoctorModalOpen}
        onClose={() => setIsDoctorModalOpen(false)}
        header={doctorHeader}
        onSave={handleSaveDoctorHeader}
        lockLicence={!isAdmin && Boolean(profile?.doctor_header?.registrationNumber)}
      />

      <PatientLookupModal
        isOpen={isPatientModalOpen}
        onClose={() => setIsPatientModalOpen(false)}
        onSelectPatient={handleSelectFromLookup}
      />
    </div>
  );
}
