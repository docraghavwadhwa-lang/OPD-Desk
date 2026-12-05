import React, { useState } from 'react';
import { Activity, Check, Stethoscope } from 'lucide-react';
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

  // Vitals input helper with automatic BMI calculation
  const handleVitalChange = (field: keyof VitalsAndExam, value: string) => {
    const updated = { ...vitalsAndExam, [field]: value };

    // Auto-calculate BMI if weight (kg) and height (cm) are available
    if (field === 'weight' || field === 'height') {
      const wt = parseFloat(field === 'weight' ? value : updated.weight);
      const ht = parseFloat(field === 'height' ? value : updated.height) / 100;
      if (wt > 0 && ht > 0) {
        updated.bmi = (wt / (ht * ht)).toFixed(1);
      } else if (!updated.weight || !updated.height) {
        // Only clear if one was explicitly emptied
        if (!value) updated.bmi = '';
      }
    }

    onVitalsExamChange(updated);
  };

  const fillNormalExam = () => {
    onVitalsExamChange({
      ...vitalsAndExam,
      cvs: 'S1, S2 heard, no murmur',
      rs: 'Bilateral vesicular breath sounds (NVBS), clear',
      pa: 'Soft, non-tender, no organomegaly',
      cns: 'Conscious, oriented, no focal deficit',
    });
  };

  const clearExam = () => {
    onVitalsExamChange({
      ...vitalsAndExam,
      cvs: '',
      rs: '',
      pa: '',
      cns: '',
      examOthers: '',
    });
  };

  // Temperature unit toggle with automatic conversion
  const toggleTempUnit = (newUnit: '°F' | '°C') => {
    const currentUnit = vitalsAndExam.tempUnit || '°F';
    if (currentUnit === newUnit) return;

    let convertedTemp = vitalsAndExam.temp;
    if (vitalsAndExam.temp && !isNaN(parseFloat(vitalsAndExam.temp))) {
      const val = parseFloat(vitalsAndExam.temp);
      if (newUnit === '°C') {
        convertedTemp = (((val - 32) * 5) / 9).toFixed(1);
      } else {
        convertedTemp = ((val * 9) / 5 + 32).toFixed(1);
      }
    }

    onVitalsExamChange({
      ...vitalsAndExam,
      tempUnit: newUnit,
      temp: convertedTemp,
    });
  };

  const currentTempUnit = vitalsAndExam.tempUnit || '°F';

  return (
    <div className="bg-white rounded-card shadow-card border border-slate-200/80 p-4 sm:p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#eef2ff] text-[#3730a3] flex items-center justify-center font-bold text-xs border border-[#e0e7ff]">
            5
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Vitals, Physical Examination & Working Diagnosis
            </h2>
            <p className="text-[11px] text-slate-500">
              Vitals with auto-BMI, systemic exam findings, past medical history and provisional diagnosis
            </p>
          </div>
        </div>
      </div>

      {/* A. VITALS & PHYSICAL EXAMINATION */}
      <div className="space-y-3 p-4 rounded-xl bg-slate-50/70 border border-slate-200/70">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#3730a3] flex items-center gap-1.5 uppercase tracking-wide">
            <Activity className="w-4 h-4 text-[#818cf8]" />
            Vitals & Systemic Examination
          </span>
          {vitalsAndExam.bmi && (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#eef2ff] text-[#3730a3] border border-[#e0e7ff]">
              BMI: <b className="font-mono">{vitalsAndExam.bmi}</b> kg/m²
            </span>
          )}
        </div>

        {/* Vitals Grid with Height, Weight, and °F/°C Toggle */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 xl:grid-cols-4 2xl:grid-cols-8 gap-2">
          {/* BP */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">BP (mmHg)</label>
            <input
              type="text"
              value={vitalsAndExam.bp}
              onChange={(e) => handleVitalChange('bp', e.target.value)}
              placeholder="120/80"
              className="w-full px-2 py-1 text-xs font-medium border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#3730a3]"
            />
          </div>

          {/* Pulse */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Pulse (/min)</label>
            <input
              type="text"
              value={vitalsAndExam.pulse}
              onChange={(e) => handleVitalChange('pulse', e.target.value)}
              placeholder="76"
              className="w-full px-2 py-1 text-xs font-medium border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#3730a3]"
            />
          </div>

          {/* Temperature with °F / °C unit toggle */}
          <div>
            <div className="flex items-center justify-between mb-0.5">
              <label className="text-[10px] font-semibold text-slate-500">Temp</label>
              <div className="inline-flex rounded border border-slate-200 p-0.5 bg-slate-100 text-[9px] font-bold">
                <button
                  type="button"
                  onClick={() => toggleTempUnit('°F')}
                  className={`px-1 rounded transition-colors ${
                    currentTempUnit === '°F' ? 'bg-[#3730a3] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  °F
                </button>
                <button
                  type="button"
                  onClick={() => toggleTempUnit('°C')}
                  className={`px-1 rounded transition-colors ${
                    currentTempUnit === '°C' ? 'bg-[#3730a3] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  °C
                </button>
              </div>
            </div>
            <input
              type="text"
              value={vitalsAndExam.temp}
              onChange={(e) => handleVitalChange('temp', e.target.value)}
              placeholder={currentTempUnit === '°F' ? '98.6' : '37.0'}
              className="w-full px-2 py-1 text-xs font-medium border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#3730a3]"
            />
          </div>

          {/* SpO2 */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">SpO2 (%)</label>
            <input
              type="text"
              value={vitalsAndExam.spo2}
              onChange={(e) => handleVitalChange('spo2', e.target.value)}
              placeholder="99"
              className="w-full px-2 py-1 text-xs font-medium border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#3730a3]"
            />
          </div>

          {/* Resp Rate */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Resp Rate</label>
            <input
              type="text"
              value={vitalsAndExam.rr}
              onChange={(e) => handleVitalChange('rr', e.target.value)}
              placeholder="18"
              className="w-full px-2 py-1 text-xs font-medium border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#3730a3]"
            />
          </div>

          {/* Height (cm) for BMI calculation */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Height (cm)</label>
            <input
              type="number"
              value={vitalsAndExam.height}
              onChange={(e) => handleVitalChange('height', e.target.value)}
              placeholder="170"
              className="w-full px-2 py-1 text-xs font-medium border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#3730a3]"
            />
          </div>

          {/* Weight (kg) for BMI calculation */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Weight (kg)</label>
            <input
              type="number"
              value={vitalsAndExam.weight}
              onChange={(e) => handleVitalChange('weight', e.target.value)}
              placeholder="65"
              className="w-full px-2 py-1 text-xs font-medium border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#3730a3]"
            />
          </div>

          {/* BMI (Autocalculated) */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
              BMI (Auto)
            </label>
            <input
              type="text"
              value={vitalsAndExam.bmi}
              onChange={(e) => handleVitalChange('bmi', e.target.value)}
              placeholder="Auto-calc"
              className="w-full px-2 py-1 text-xs font-bold border border-slate-200 rounded-lg bg-white text-[#3730a3] focus:outline-none focus:border-[#3730a3]"
            />
          </div>
        </div>

        {/* Systemic Examination Inputs */}
        <div className="pt-2 border-t border-slate-200/60">
          <div className="flex justify-between items-center mb-1.5">
            <label className="text-[11px] font-bold text-slate-700">
              Systemic Examination Findings (defaults to normal if left empty):
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={fillNormalExam}
                className="text-[10px] font-semibold text-[#3730a3] hover:text-[#818cf8] px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                Fill Normal
              </button>
              {(vitalsAndExam.cvs || vitalsAndExam.rs || vitalsAndExam.pa || vitalsAndExam.cns) && (
                <button
                  type="button"
                  onClick={clearExam}
                  className="text-[10px] text-slate-500 hover:text-slate-700 px-1.5 py-0.5"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4 gap-2">
            <input
              type="text"
              value={vitalsAndExam.cvs}
              onChange={(e) => handleVitalChange('cvs', e.target.value)}
              placeholder="CVS (e.g. S1S2 heard, no murmur)"
              className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#3730a3]"
            />
            <input
              type="text"
              value={vitalsAndExam.rs}
              onChange={(e) => handleVitalChange('rs', e.target.value)}
              placeholder="RS (e.g. NVBS, clear)"
              className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#3730a3]"
            />
            <input
              type="text"
              value={vitalsAndExam.pa}
              onChange={(e) => handleVitalChange('pa', e.target.value)}
              placeholder="P/A (e.g. Soft, non-tender)"
              className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#3730a3]"
            />
            <input
              type="text"
              value={vitalsAndExam.cns}
              onChange={(e) => handleVitalChange('cns', e.target.value)}
              placeholder="CNS (e.g. Conscious, oriented)"
              className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#3730a3]"
            />
          </div>
          <div className="mt-2">
            <input
              type="text"
              value={vitalsAndExam.examOthers}
              onChange={(e) => handleVitalChange('examOthers', e.target.value)}
              placeholder="Other examination notes (e.g. No pallor, icterus, clubbing, cyanosis, lymphadenopathy, edema)"
              className="w-full px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#3730a3]"
            />
          </div>
        </div>
      </div>

      {/* B. PAST MEDICAL HISTORY */}
      <div className="space-y-2 pt-2 border-t border-slate-100">
        <label className="block text-xs font-semibold text-slate-700">
          Past Medical History:
        </label>
        <div className="flex flex-wrap gap-1.5">
          {PAST_HISTORY_PRESETS.map((item) => {
            const active = pastHistory.selected.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => togglePast(item)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${
                  active
                    ? 'bg-[#3730a3] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {active && <Check className="w-3 h-3 text-[#818cf8]" />}
                {item}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={customPast}
            onChange={(e) => setCustomPast(e.target.value)}
            placeholder="Others, please specify past history..."
            className="flex-1 px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#3730a3]"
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
            className="px-3 py-1 text-xs font-bold text-white bg-[#3730a3] hover:bg-[#312e81] rounded-lg transition-colors"
          >
            Add
          </button>
        </div>
      </div>

      {/* C. FAMILY HISTORY */}
      <div className="space-y-2 pt-2 border-t border-slate-100">
        <label className="block text-xs font-semibold text-slate-700">
          Family History:
        </label>
        <div className="flex flex-wrap gap-1.5">
          {FAMILY_HISTORY_PRESETS.map((item) => {
            const active = familyHistory.selected.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggleFam(item)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${
                  active
                    ? 'bg-[#3730a3] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {active && <Check className="w-3 h-3 text-[#818cf8]" />}
                {item}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={customFam}
            onChange={(e) => setCustomFam(e.target.value)}
            placeholder="Others, please specify family history note..."
            className="flex-1 px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#3730a3]"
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
            className="px-3 py-1 text-xs font-bold text-white bg-[#3730a3] hover:bg-[#312e81] rounded-lg transition-colors"
          >
            Add
          </button>
        </div>
      </div>

      {/* D. WORKING DIAGNOSIS */}
      <div className="space-y-2 pt-2 border-t border-slate-100">
        <label className="block text-xs font-semibold text-slate-700 flex items-center gap-1">
          <Stethoscope className="w-3.5 h-3.5 text-[#3730a3]" />
          Provisional / Working Diagnosis:
        </label>
        <div className="flex flex-wrap gap-1.5">
          {WORKING_DIAGNOSES_PRESETS.map((item) => {
            const active = workingDiagnosis.selected.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggleDiag(item)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${
                  active
                    ? 'bg-[#3730a3] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {active && <Check className="w-3 h-3 text-[#818cf8]" />}
                {item}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={customDiag}
            onChange={(e) => setCustomDiag(e.target.value)}
            placeholder="Others, please specify custom provisional diagnosis..."
            className="flex-1 px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#3730a3]"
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
            className="px-3 py-1 text-xs font-bold text-white bg-[#3730a3] hover:bg-[#312e81] rounded-lg transition-colors"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
};
