import React, { useState } from 'react';
import { HeartPulse, Check, Plus, Stethoscope } from 'lucide-react';
import { VitalsAndExam } from '../types/clinical';
import { PAST_HISTORY_PRESETS, FAMILY_HISTORY_PRESETS, WORKING_DIAGNOSES_PRESETS } from '../data/clinicalPresets';

interface AdditionalClinicalSectionProps {
  pastHistory: { selected: string[]; others: string };
  onPastHistoryChange: (past: { selected: string[]; others: string }) => void;
  familyHistory: { selected: string[]; note: string; others: string };
  onFamilyHistoryChange: (fam: { selected: string[]; note: string; others: string }) => void;
  vitalsAndExam: VitalsAndExam;
  onVitalsExamChange: (vitals: VitalsAndExam) => void;
  workingDiagnosis: { selected: string[]; others: string };
  onWorkingDiagnosisChange: (diag: { selected: string[]; others: string }) => void;
}

export const AdditionalClinicalSection: React.FC<AdditionalClinicalSectionProps> = ({
  pastHistory,
  onPastHistoryChange,
  familyHistory,
  onFamilyHistoryChange,
  vitalsAndExam,
  onVitalsExamChange,
  workingDiagnosis,
  onWorkingDiagnosisChange,
}) => {
  const [customPast, setCustomPast] = useState('');
  const [customFam, setCustomFam] = useState('');
  const [customDiag, setCustomDiag] = useState('');

  // Toggle helpers
  const togglePast = (item: string) => {
    const exists = pastHistory.selected.includes(item);
    onPastHistoryChange({
      ...pastHistory,
      selected: exists
        ? pastHistory.selected.filter((i) => i !== item)
        : [...pastHistory.selected, item],
    });
  };

  const toggleFam = (item: string) => {
    const exists = familyHistory.selected.includes(item);
    onFamilyHistoryChange({
      ...familyHistory,
      selected: exists
        ? familyHistory.selected.filter((i) => i !== item)
        : [...familyHistory.selected, item],
    });
  };

  const toggleDiag = (item: string) => {
    const exists = workingDiagnosis.selected.includes(item);
    onWorkingDiagnosisChange({
      ...workingDiagnosis,
      selected: exists
        ? workingDiagnosis.selected.filter((i) => i !== item)
        : [...workingDiagnosis.selected, item],
    });
  };

  // Vitals input helper
  const handleVitalChange = (field: keyof VitalsAndExam, value: string) => {
    const updated = { ...vitalsAndExam, [field]: value };
    // Auto-calculate BMI if weight (kg) and height (cm) are available
    if ((field === 'weight' || field === 'height') && updated.weight && updated.height) {
      const wt = parseFloat(updated.weight);
      const ht = parseFloat(updated.height) / 100;
      if (wt > 0 && ht > 0) {
        updated.bmi = (wt / (ht * ht)).toFixed(1);
      }
    }
    onVitalsExamChange(updated);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
            5
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Vitals, Examination, Clinical History & Working Diagnosis
            </h2>
            <p className="text-[11px] text-slate-500">
              Quick toggles for past illnesses, targeted family history, vitals & systemic examination
            </p>
          </div>
        </div>
      </div>

      {/* A. VITALS & CLINICAL EXAMINATION */}
      <div className="space-y-3 p-4 rounded-xl bg-slate-50 border border-slate-200/70">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5 uppercase">
            <HeartPulse className="w-4 h-4 text-rose-600" />
            Vitals & Physical Examination
          </span>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-slate-500">General Exam:</span>
            {(['Normal', 'Abnormal'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => handleVitalChange('generalExamStatus', status)}
                className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                  vitalsAndExam.generalExamStatus === status
                    ? status === 'Normal' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                    : 'bg-white border text-slate-600'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Vitals Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
          <div>
            <label className="block text-[10px] font-semibold text-slate-600">BP (mmHg)</label>
            <input
              type="text"
              value={vitalsAndExam.bp}
              onChange={(e) => handleVitalChange('bp', e.target.value)}
              placeholder="120/80"
              className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-600">Pulse (/min)</label>
            <input
              type="text"
              value={vitalsAndExam.pulse}
              onChange={(e) => handleVitalChange('pulse', e.target.value)}
              placeholder="76"
              className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-600">Temp (°F)</label>
            <input
              type="text"
              value={vitalsAndExam.temp}
              onChange={(e) => handleVitalChange('temp', e.target.value)}
              placeholder="98.6"
              className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-600">SpO2 (%)</label>
            <input
              type="text"
              value={vitalsAndExam.spo2}
              onChange={(e) => handleVitalChange('spo2', e.target.value)}
              placeholder="98"
              className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-600">Weight (kg)</label>
            <input
              type="text"
              value={vitalsAndExam.weight}
              onChange={(e) => handleVitalChange('weight', e.target.value)}
              placeholder="68"
              className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-600">Height (cm)</label>
            <input
              type="text"
              value={vitalsAndExam.height}
              onChange={(e) => handleVitalChange('height', e.target.value)}
              placeholder="170"
              className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-600">BMI</label>
            <input
              type="text"
              value={vitalsAndExam.bmi}
              readOnly
              placeholder="23.5"
              className="w-full px-2 py-1 text-xs border border-slate-200 rounded bg-slate-100 font-mono text-slate-700"
            />
          </div>
        </div>

        {/* Systemic Examination Blocks */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 pt-1">
          <div>
            <label className="block text-[10px] font-semibold text-slate-600">CVS</label>
            <input
              type="text"
              value={vitalsAndExam.cvs}
              onChange={(e) => handleVitalChange('cvs', e.target.value)}
              placeholder="S1 S2 heard, no murmurs"
              className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-600">Respiratory (RS)</label>
            <input
              type="text"
              value={vitalsAndExam.rs}
              onChange={(e) => handleVitalChange('rs', e.target.value)}
              placeholder="NVBS, no rhonchi / crepts"
              className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-600">Per Abdomen (P/A)</label>
            <input
              type="text"
              value={vitalsAndExam.pa}
              onChange={(e) => handleVitalChange('pa', e.target.value)}
              placeholder="Soft, non-tender, no organomegaly"
              className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-600">CNS / General</label>
            <input
              type="text"
              value={vitalsAndExam.cns}
              onChange={(e) => handleVitalChange('cns', e.target.value)}
              placeholder="Conscious, oriented, no focal deficit"
              className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
            />
          </div>
        </div>

        {/* Examination Others, Please Specify */}
        <div className="pt-1">
          <input
            type="text"
            value={vitalsAndExam.examOthers}
            onChange={(e) => handleVitalChange('examOthers', e.target.value)}
            placeholder="Others, please specify custom examination findings (e.g. ENT, local joint, skin findings)..."
            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
          />
        </div>
      </div>

      {/* B. PAST MEDICAL HISTORY */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-slate-700">
          Past Medical & Chronic History:
        </label>
        <div className="flex flex-wrap gap-1.5">
          {PAST_HISTORY_PRESETS.map((item) => {
            const active = pastHistory.selected.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => togglePast(item)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1 ${
                  active
                    ? 'bg-sky-700 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {active && <Check className="w-3 h-3" />}
                {item}
              </button>
            );
          })}
        </div>
        {/* Past History Others, Please Specify */}
        <div className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={customPast}
            onChange={(e) => setCustomPast(e.target.value)}
            placeholder="Others, please specify past history..."
            className="flex-1 px-2.5 py-1 text-xs border border-slate-300 rounded bg-white"
          />
          <button
            type="button"
            onClick={() => {
              if (customPast.trim()) {
                onPastHistoryChange({
                  ...pastHistory,
                  others: pastHistory.others
                    ? `${pastHistory.others}, ${customPast.trim()}`
                    : customPast.trim(),
                });
                setCustomPast('');
              }
            }}
            className="px-2.5 py-1 text-xs font-semibold text-sky-700 bg-sky-50 rounded border border-sky-200"
          >
            Add
          </button>
        </div>
      </div>

      {/* C. FAMILY HISTORY (Briefly touched upon per spec) */}
      <div className="space-y-2 pt-2 border-t border-slate-100">
        <label className="block text-xs font-semibold text-slate-700">
          Family History (Brief Screen):
        </label>
        <div className="flex flex-wrap gap-1.5">
          {FAMILY_HISTORY_PRESETS.map((item) => {
            const active = familyHistory.selected.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggleFam(item)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1 ${
                  active
                    ? 'bg-sky-700 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {active && <Check className="w-3 h-3" />}
                {item}
              </button>
            );
          })}
        </div>
        {/* Family History Others, Please Specify */}
        <div className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={customFam}
            onChange={(e) => setCustomFam(e.target.value)}
            placeholder="Others, please specify family history note..."
            className="flex-1 px-2.5 py-1 text-xs border border-slate-300 rounded bg-white"
          />
          <button
            type="button"
            onClick={() => {
              if (customFam.trim()) {
                onFamilyHistoryChange({
                  ...familyHistory,
                  others: familyHistory.others
                    ? `${familyHistory.others}, ${customFam.trim()}`
                    : customFam.trim(),
                });
                setCustomFam('');
              }
            }}
            className="px-2.5 py-1 text-xs font-semibold text-sky-700 bg-sky-50 rounded border border-sky-200"
          >
            Add
          </button>
        </div>
      </div>

      {/* D. WORKING DIAGNOSIS */}
      <div className="space-y-2 pt-2 border-t border-slate-100">
        <label className="block text-xs font-semibold text-slate-700 flex items-center gap-1">
          <Stethoscope className="w-3.5 h-3.5 text-sky-600" />
          Working / Provisional Diagnosis:
        </label>
        <div className="flex flex-wrap gap-1.5">
          {WORKING_DIAGNOSES_PRESETS.map((item) => {
            const active = workingDiagnosis.selected.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggleDiag(item)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1 ${
                  active
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {active && <Check className="w-3 h-3" />}
                {item}
              </button>
            );
          })}
        </div>
        {/* Diagnosis Others, Please Specify */}
        <div className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={customDiag}
            onChange={(e) => setCustomDiag(e.target.value)}
            placeholder="Others, please specify custom working diagnosis..."
            className="flex-1 px-2.5 py-1 text-xs border border-slate-300 rounded bg-white"
          />
          <button
            type="button"
            onClick={() => {
              if (customDiag.trim()) {
                onWorkingDiagnosisChange({
                  ...workingDiagnosis,
                  others: workingDiagnosis.others
                    ? `${workingDiagnosis.others}; ${customDiag.trim()}`
                    : customDiag.trim(),
                });
                setCustomDiag('');
              }
            }}
            className="px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 rounded border border-emerald-200"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
};
