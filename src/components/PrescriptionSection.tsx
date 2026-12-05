import React, { useState } from 'react';
import { Pill, Plus, Trash2, Copy } from 'lucide-react';
import { MedicationItem, DosageForm } from '../types/prescription';
import { TIMING_TRANSLATIONS } from '../data/bilingualAdvice';
import { getRegionalLanguage, regionalText } from '../data/regionalLanguages';

interface PrescriptionSectionProps {
  medications: MedicationItem[];
  onAddMedication: (med: MedicationItem) => void;
  onUpdateMedication: (id: string, updated: Partial<MedicationItem>) => void;
  onRemoveMedication: (id: string) => void;
  isBilingual: boolean;
  regionalLanguage?: string;
}

const DOSAGE_FORMS: DosageForm[] = [
  'Tab',
  'Cap',
  'Syp',
  'Inj',
  'Drops',
  'Oint',
  'Inhaler',
  'Powder',
  'Others',
];

const COMMON_FREQUENCIES = [
  '1-0-1',
  '1-0-0',
  '0-0-1',
  '0-1-0',
  '1-1-1',
  '1-1-1-1',
  '1-0-1-0',
  '1-0-0-0',
  '0-0-0-1',
  'SOS',
  'STAT',
  'Once a week',
  'Twice a week',
  'Alternate days',
  'Every 4 hours',
  'Every 6 hours',
  'Every 8 hours',
  'Every 12 hours',
  'Before bedtime (HS)',
  'Others, please specify',
];

const FREQUENCY_LABELS: Record<string, string> = {
  '1-0-1': '1-0-1 (Twice daily / BD)',
  '1-0-0': '1-0-0 (Once daily - Morning / OD mane)',
  '0-0-1': '0-0-1 (Once daily - Night / OD nocte / HS)',
  '0-1-0': '0-1-0 (Once daily - Afternoon)',
  '1-1-1': '1-1-1 (Thrice daily / TDS)',
  '1-1-1-1': '1-1-1-1 (Four times daily / QID)',
  '1-0-1-0': '1-0-1-0 (Morning & Evening)',
  '1-0-0-0': '1-0-0-0 (Morning only)',
  '0-0-0-1': '0-0-0-1 (Bedtime only)',
  'SOS': 'SOS / As needed (PRN)',
  'STAT': 'STAT (Single dose / Immediately)',
  'Once a week': 'Once a week (Weekly / QW)',
  'Twice a week': 'Twice a week (BIW)',
  'Alternate days': 'Alternate days (QOD)',
  'Every 4 hours': 'Every 4 hours (q4h)',
  'Every 6 hours': 'Every 6 hours (q6h)',
  'Every 8 hours': 'Every 8 hours (q8h)',
  'Every 12 hours': 'Every 12 hours (q12h)',
  'Before bedtime (HS)': 'Before bedtime (HS)',
  'Others, please specify': 'Others, please specify...',
};

const TIMING_OPTIONS = [
  'Before food',
  'After food',
  'With food',
  'Empty stomach',
  'At bedtime (HS)',
  'SOS / As needed',
  'Others, please specify',
];

export const PrescriptionSection: React.FC<PrescriptionSectionProps> = ({
  medications,
  onAddMedication,
  onUpdateMedication,
  onRemoveMedication,
  isBilingual,
  regionalLanguage,
}) => {
  const regionalLang = getRegionalLanguage(regionalLanguage);
  const timingRegional = (t: string) =>
    isBilingual ? regionalText(regionalLanguage, `timing:${t}`, TIMING_TRANSLATIONS[t]) : '';
  // New medication form state
  const [genericName, setGenericName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [dosageForm, setDosageForm] = useState<DosageForm>('Tab');
  const [strength, setStrength] = useState('');
  const [dose, setDose] = useState('1 Tab');
  const [frequency, setFrequency] = useState('1-0-1');
  const [customFrequency, setCustomFrequency] = useState('');
  const isCustomFrequencySelected = frequency === 'Others, please specify';

  const handleFrequencyChange = (val: string) => {
    setFrequency(val);
    if (val !== 'Others, please specify') {
      setCustomFrequency('');
    }
  };
  const [timing, setTiming] = useState('After food');
  const [customTiming, setCustomTiming] = useState('');
  const [duration, setDuration] = useState('5 days');
  const [totalQuantity, setTotalQuantity] = useState('10 Tabs');
  const [instructions, setInstructions] = useState('');
  const [customForm, setCustomForm] = useState('');

  const isCustomTimingSelected = timing === 'Others, please specify';

  const handleTimingChange = (val: string) => {
    setTiming(val);
    if (val !== 'Others, please specify') {
      setCustomTiming('');
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!genericName.trim()) return;

    const finalTiming = isCustomTimingSelected ? (customTiming.trim() || 'As directed') : timing;

    const newMed: MedicationItem = {
      id: `med_${Date.now()}`,
      genericName: genericName.trim().toUpperCase(),
      brandName: brandName.trim().toUpperCase() || undefined,
      dosageForm: dosageForm === 'Others' && customForm ? (customForm.trim() as any) : dosageForm,
      strength: strength.trim(),
      dose: dose.trim(),
      frequency: isCustomFrequencySelected ? (customFrequency.trim() || 'As directed') : frequency.trim(),
      timing: finalTiming,
      duration: duration.trim(),
      totalQuantity: totalQuantity.trim(),
      instructions: instructions.trim() || undefined,
    };

    onAddMedication(newMed);

    // Reset inputs
    setGenericName('');
    setBrandName('');
    setStrength('');
    setCustomForm('');
    setCustomFrequency('');
    setInstructions('');
  };

  const duplicateMed = (med: MedicationItem) => {
    onAddMedication({
      ...med,
      id: `med_${Date.now()}`,
    });
  };

  return (
    <div className="bg-white rounded-card shadow-card border border-slate-200/80 p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#eef2ff] text-[#3730a3] flex items-center justify-center font-bold text-xs border border-[#e0e7ff]">
            6
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <span>Prescription Entry (Rx)</span>
              <span className="text-[11px] font-semibold text-[#3730a3] bg-[#eef2ff] px-2 py-0.5 rounded border border-[#e0e7ff]">
                NMC Capital Generic Standard
              </span>
            </h2>
            <p className="text-[11px] text-slate-500">
              Generic names automatically capitalized with dosage form, strength, frequency, timing, duration, and total quantity
            </p>
          </div>
        </div>

        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#eef2ff] text-[#3730a3] border border-[#e0e7ff]">
          {medications.length} items prescribed
        </span>
      </div>

      {/* Medication Quick Entry Form */}
      <form onSubmit={handleFormSubmit} className="p-4 bg-[#eef2ff]/40 border border-[#e0e7ff] rounded-xl space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 xl:grid-cols-3 2xl:grid-cols-6 gap-3">
          {/* Generic Name (Forced to CAPITAL letters) */}
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1">
              <Pill className="w-3.5 h-3.5 text-[#818cf8]" /> Generic Name (CAPITALS) *
            </label>
            <input
              type="text"
              value={genericName}
              onChange={(e) => setGenericName(e.target.value.toUpperCase())}
              placeholder="e.g. PARACETAMOL, AMOXICILLIN"
              required
              className="w-full px-3 py-2 text-xs font-bold border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] uppercase tracking-wide bg-white"
            />
          </div>

          {/* Optional Brand Name */}
          <div className="md:col-span-1">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Brand (Optional)
            </label>
            <input
              type="text"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value.toUpperCase())}
              placeholder="e.g. DOLO, AUGMENTIN"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] bg-white uppercase font-bold"
            />
          </div>

          {/* Dosage Form */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Dosage Form *
            </label>
            <select
              value={dosageForm}
              onChange={(e) => setDosageForm(e.target.value as DosageForm)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] bg-white text-slate-800"
            >
              {DOSAGE_FORMS.map((form) => (
                <option key={form} value={form}>
                  {form}
                </option>
              ))}
            </select>
            {dosageForm === 'Others' && (
              <input
                type="text"
                value={customForm}
                onChange={(e) => setCustomForm(e.target.value)}
                placeholder="Specify form"
                className="w-full mt-1.5 px-2 py-1 text-xs border border-slate-300 rounded bg-white"
              />
            )}
          </div>

          {/* Strength */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Strength
            </label>
            <input
              type="text"
              value={strength}
              onChange={(e) => setStrength(e.target.value)}
              placeholder="e.g. 650 mg, 500 mg"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] bg-white font-mono"
            />
          </div>

          {/* Frequency Dropdown with Exhaustive Options & 1-Click Presets */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Frequency *
            </label>
            <select
              value={frequency}
              onChange={(e) => handleFrequencyChange(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] bg-white text-slate-800 font-mono"
            >
              {COMMON_FREQUENCIES.map((freq) => (
                <option key={freq} value={freq}>
                  {FREQUENCY_LABELS[freq] || freq}
                </option>
              ))}
            </select>

            {isCustomFrequencySelected && (
              <input
                type="text"
                value={customFrequency}
                onChange={(e) => setCustomFrequency(e.target.value)}
                placeholder="Specify custom frequency (e.g. 2 puffs BD)..."
                className="w-full mt-1.5 px-3 py-1.5 text-xs border border-[#818cf8] rounded-lg bg-white"
                autoFocus
              />
            )}

            {/* Quick 1-click Frequency Presets */}
            <div className="flex flex-wrap gap-1 mt-1.5">
              {['1-0-1', '1-0-0', '0-0-1', '1-1-1', 'SOS', 'STAT'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleFrequencyChange(preset)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors ${
                    frequency === preset
                      ? 'bg-[#3730a3] text-white font-bold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Timing Dropdown (Reliable <select> with working options) */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Timing Relative to Meals *
            </label>
            <select
              value={timing}
              onChange={(e) => handleTimingChange(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] bg-white text-slate-800"
            >
              {TIMING_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>

            {isCustomTimingSelected && (
              <input
                type="text"
                value={customTiming}
                onChange={(e) => setCustomTiming(e.target.value)}
                placeholder="Specify custom timing..."
                className="w-full mt-1.5 px-3 py-1.5 text-xs border border-[#818cf8] rounded-lg bg-white"
                autoFocus
              />
            )}

            {timingRegional(timing) && (
              <span dir="auto" className="text-[10px] text-[#3730a3] block mt-1 font-medium font-regional">
                {regionalLang?.native}: {timingRegional(timing)}
              </span>
            )}
          </div>

          {/* Duration */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Duration *
            </label>
            <input
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g. 5 days, 1 week"
              required
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] bg-white"
            />
          </div>

          {/* Total Quantity */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Total Qty (Dispense) *
            </label>
            <input
              type="text"
              value={totalQuantity}
              onChange={(e) => setTotalQuantity(e.target.value)}
              placeholder="e.g. 10 Tabs, 1 Bottle"
              required
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] bg-white font-mono"
            />
          </div>

          {/* Action Button */}
          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              className="w-full py-2 px-4 text-xs font-bold text-white bg-[#3730a3] hover:bg-[#312e81] rounded-lg shadow-sm transition-colors flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Add Prescription Item
            </button>
          </div>
        </div>
      </form>

      {/* Prescription List Table (Without serial numbers per Requirement 4) */}
      {medications.length === 0 ? (
        <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
          No medications added yet. Type generic medicine above to prescribe.
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#eef2ff]/80 text-[#3730a3] font-semibold border-b border-slate-200">
              <tr>
                <th className="p-2.5">Generic Medicine (CAPITALS)</th>
                <th className="p-2.5">Form & Strength</th>
                <th className="p-2.5">Freq & Timing</th>
                <th className="p-2.5">Duration</th>
                <th className="p-2.5">Total Qty</th>
                <th className="p-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {medications.map((med) => {
                const timingHin = timingRegional(med.timing);
                return (
                  <tr key={med.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-2.5">
                      <div className="font-bold text-slate-900 tracking-wide text-[13px]">
                        {med.genericName}
                      </div>
                      {med.brandName && (
                        <div className="text-[11px] font-bold text-slate-800">
                          Brand: <span className="font-bold uppercase text-slate-900">{med.brandName.toUpperCase()}</span>
                        </div>
                      )}
                    </td>
                    <td className="p-2.5">
                      <span className="font-semibold text-slate-700">{med.dosageForm}</span>
                      {med.strength && <span className="text-slate-500 font-mono"> {med.strength}</span>}
                    </td>
                    <td className="p-2.5">
                      <span className="px-2 py-0.5 rounded bg-[#eef2ff] text-[#3730a3] font-bold font-mono text-[11px] border border-[#e0e7ff]">
                        {med.frequency}
                      </span>
                      <div className="text-[11px] text-slate-600 mt-0.5">
                        {med.timing}
                        {isBilingual && timingHin && (
                          <span dir="auto" className="text-[#3730a3] block text-[10px] font-regional">
                            ({timingHin})
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-2.5 text-slate-700 font-medium">{med.duration}</td>
                    <td className="p-2.5 font-bold text-[#3730a3] font-mono">{med.totalQuantity}</td>
                    <td className="p-2.5 text-right space-x-1">
                      <button
                        type="button"
                        onClick={() => duplicateMed(med)}
                        className="p-1 text-slate-400 hover:text-[#3730a3] rounded hover:bg-slate-100"
                        title="Duplicate entry"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveMedication(med.id)}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100"
                        title="Delete medicine"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
