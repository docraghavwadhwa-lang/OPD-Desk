import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { DoctorSettingsModal } from './components/DoctorSettingsModal';
import { PatientLookupModal } from './components/PatientLookupModal';
import { PatientSection } from './components/PatientSection';
import { SymptomsSection } from './components/SymptomsSection';
import { MicroHopiSection } from './components/MicroHopiSection';
import { PertinentHistorySection } from './components/PertinentHistorySection';
import { AdditionalClinicalSection } from './components/AdditionalClinicalSection';
import { PrescriptionSection } from './components/PrescriptionSection';
import { LabOrdersSection } from './components/LabOrdersSection';
import { AdviceSection } from './components/AdviceSection';
import { RemarksSection } from './components/RemarksSection';
import { PdfActionToolbar } from './components/PdfActionToolbar';
import { LiveA4Preview } from './components/preview/LiveA4Preview';

import { DoctorHeader, DEFAULT_DOCTOR_HEADER } from './types/doctor';
import { PatientDetails, PatientRecord } from './types/patient';
import { ClinicalWorkflowState, ChiefComplaintItem, MicroHopi } from './types/clinical';
import { MedicationItem } from './types/prescription';
import { LabOrderItem, LabDepartment } from './types/labs';
import { AdviceDetails } from './types';
import { loadDoctorHeader, saveDoctorHeader, generateNextUhid } from './utils/storage';
import { getCurrentTime24 } from './utils/age';

export default function App() {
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
    saveDoctorHeader(newHeader);
  };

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

  // Clear / Reset patient form
  const handleClearPatientForm = () => {
    if (window.confirm('Start a new OPD consultation? (Current form entries will be reset)')) {
      setPatient(createNewPatient());
      setClinical(initialClinical);
      setMedications([]);
      setLabOrders([]);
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

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <div>
        {/* Top Sticky Header */}
        <div className="no-print">
          <Header
          doctorHeader={doctorHeader}
          onOpenSettings={() => setIsDoctorModalOpen(true)}
          onOpenPatientLookup={() => setIsPatientModalOpen(true)}
          isBilingual={advice.isBilingual}
          onToggleBilingual={() => setAdvice((prev) => ({ ...prev, isBilingual: !prev.isBilingual }))}
        />
        </div>

        {/* View Switcher for Screens below XL */}
        <div className="no-print xl:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setMobileTab('form')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              mobileTab === 'form'
                ? 'bg-[#013c44] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Clinical Form Entry
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('preview')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              mobileTab === 'preview'
                ? 'bg-[#013c44] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Live A4 Preview
          </button>
        </div>

        {/* Main OPD Consultation Workspace: Responsive Side-by-Side on XL */}
        <main className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6">
          <div className="xl:grid xl:grid-cols-12 xl:gap-6 items-start">
            {/* Left Column: Clinical Input Forms (7 of 12 columns) */}
            <div className={`no-print space-y-6 xl:col-span-7 ${mobileTab === 'preview' ? 'hidden xl:block' : 'block'}`}>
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
              />

              {/* Section 9: Doctor's Custom Remarks & Placement */}
              <RemarksSection
                remarks={clinical.remarks}
                onChangeRemarks={(remarks) => setClinical((prev) => ({ ...prev, remarks }))}
              />
            </div>

            {/* Right Column: Docked Live A4 Preview (5 of 12 columns) */}
            <div
              className={`xl:col-span-5 xl:sticky xl:top-20 xl:self-start xl:max-h-[calc(100vh-6.5rem)] ${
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
      />

      <PatientLookupModal
        isOpen={isPatientModalOpen}
        onClose={() => setIsPatientModalOpen(false)}
        onSelectPatient={handleSelectFromLookup}
      />
    </div>
  );
}
