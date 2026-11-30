import React, { useState } from 'react';
import { Pill, Plus, Trash2, Copy, FileText, AlertTriangle } from 'lucide-react';
import { MedicationItem, DosageForm } from '../types/prescription';
import { TIMING_TRANSLATIONS } from '../data/bilingualAdvice';

interface PrescriptionSectionProps {
  medications: MedicationItem[];
  onAddMedication: (med: MedicationItem) => void;
  onUpdateMedication: (id: string, updated: Partial<MedicationItem>) => void;
  onRemoveMedication: (id: string) => void;
  isBilingual: boolean;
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
  '1-1-1',
  '1-1-1-1',
  'SOS',
  'STAT',
  'Once a week',
];

const COMMON_TIMINGS = [
  'After food',
  'Before food',
  'With food',
  'Bedtime',
  'Empty stomach',
];

export const PrescriptionSection: React.FC<PrescriptionSectionProps> = ({
  medications,
  onAddMedication,
  onUpdateMedication,
  onRemoveMedication,
  isBilingual,
}) => {
  // New medication form state
  const [genericName, setGenericName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [dosageForm, setDosageForm] = useState<DosageForm>('Tab');
  const [strength, setStrength] = useState('');
  const [dose, setDose] = useState('1 Tab');
  const [frequency, setFrequency] = useState('1-0-1');
  const [timing, setTiming] = useState('After food');
  const [duration, setDuration] = useState('5 days');
  const [totalQuantity, setTotalQuantity] = useState('10 Tabs');
  const [instructions, setInstructions] = useState('');
  const [customForm, setCustomForm] = useState('');

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!genericName.trim()) return;

    const newMed: MedicationItem = {
      id: `med_${Date.now()}`,
      // Force CAPITAL letters per NMC guidelines
      genericName: genericName.trim().toUpperCase(),
      brandName: brandName.trim() || undefined,
      dosageForm: dosageForm === 'Others' && customForm ? (customForm.trim() as any) : dosageForm,
      strength: strength.trim(),
      dose: dose.trim(),
      frequency: frequency.trim(),
      timing: timing.trim(),
      duration: duration.trim(),
      totalQuantity: totalQuantity.trim(),
      instructions: instructions.trim() || undefined,
    };

    onAddMedication(newMed);

    // Reset inputs but preserve common defaults
    setGenericName('');
    setBrandName('');
    setStrength('');
    setCustomForm('');
    setInstructions('');
  };

  const duplicateMed = (med: MedicationItem) => {
    onAddMedication({
      ...med,
      id: `med_${Date.now()}`,
    });
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
            6
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
              <span>Prescription Entry (Rx)</span>
              <span className="text-[11px] font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                Strict Indian Medico-Legal Compliance (NMC & Drugs Rules)
              </span>
            </h2>
            <p className="text-[11px] text-slate-500">
              Generic drug names automatically capitalized with dosage, frequency, duration, timing, and total quantity to dispense
            </p>
          </div>
        </div>

        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800">
          {medications.length} items prescribed
        </span>
      </div>

      {/* Medication Quick Entry Form */}
      <form onSubmit={handleFormSubmit} className="p-4 bg-sky-50/40 border border-sky-100 rounded-xl space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-3">
          {/* Generic Name (Forced to CAPITAL letters) */}
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1">
              <Pill className="w-3.5 h-3.5 text-sky-600" /> Generic Name (CAPITALS) *
            </label>
            <input
              type="text"
              value={genericName}
              onChange={(e) => setGenericName(e.target.value.toUpperCase())}
              placeholder="e.g. PARACETAMOL, AMOXICILLIN"
              required
              className="w-full px-3 py-2 text-xs font-bold border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 uppercase tracking-wide bg-white"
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
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="e.g. Dolo, Augmentin"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 bg-white"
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
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 bg-white"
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
                className="w-full mt-1 px-2 py-1 text-xs border border-slate-300 rounded bg-white"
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
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 bg-white font-mono"
            />
          </div>

          {/* Frequency */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Frequency *
            </label>
            <input
              type="text"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
              list="frequency-list"
              placeholder="1-0-1"
              required
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 bg-white font-mono"
            />
            <datalist id="frequency-list">
              {COMMON_FREQUENCIES.map((freq) => (
                <option key={freq} value={freq} />
              ))}
            </datalist>
          </div>

          {/* Timing (Before/After Food, etc.) */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Timing Relative to Meals *
            </label>
            <input
              type="text"
              value={timing}
              onChange={(e) => setTiming(e.target.value)}
              list="timing-list"
              placeholder="After food"
              required
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 bg-white"
            />
            <datalist id="timing-list">
              {COMMON_TIMINGS.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
            {isBilingual && TIMING_TRANSLATIONS[timing] && (
              <span className="text-[10px] text-amber-800 block mt-0.5 font-medium">
                हिंदी: {TIMING_TRANSLATIONS[timing]}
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
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 bg-white"
            />
          </div>

          {/* Total Quantity to Dispense */}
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
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 bg-white font-mono"
            />
          </div>

          {/* Action Button */}
          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              className="w-full py-2 px-4 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-sm shadow-sky-600/20 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Prescription Item
            </button>
          </div>
        </div>
      </form>

      {/* Prescription List Table */}
      {medications.length === 0 ? (
        <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
          No medications added yet. Type generic medicine above to prescribe.
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100/80 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="p-2.5">#</th>
                <th className="p-2.5">Generic Medicine (CAPITALS)</th>
                <th className="p-2.5">Form & Strength</th>
                <th className="p-2.5">Freq & Timing</th>
                <th className="p-2.5">Duration</th>
                <th className="p-2.5">Total Qty</th>
                <th className="p-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {medications.map((med, idx) => {
                const timingHin = TIMING_TRANSLATIONS[med.timing];
                return (
                  <tr key={med.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-2.5 font-bold text-slate-400">{idx + 1}</td>
                    <td className="p-2.5">
                      <div className="font-bold text-slate-900 tracking-wide text-[13px]">
                        {med.genericName}
                      </div>
                      {med.brandName && (
                        <div className="text-[11px] text-slate-500">
                          Brand: {med.brandName}
                        </div>
                      )}
                    </td>
                    <td className="p-2.5">
                      <span className="font-semibold text-slate-700">{med.dosageForm}</span>
                      {med.strength && <span className="text-slate-500 font-mono"> {med.strength}</span>}
                    </td>
                    <td className="p-2.5">
                      <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-800 font-bold font-mono text-[11px] border border-sky-100">
                        {med.frequency}
                      </span>
                      <div className="text-[11px] text-slate-600 mt-0.5">
                        {med.timing}
                        {isBilingual && timingHin && (
                          <span className="text-amber-800 block text-[10px]">
                            ({timingHin})
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-2.5 text-slate-700 font-medium">{med.duration}</td>
                    <td className="p-2.5 font-bold text-sky-700 font-mono">{med.totalQuantity}</td>
                    <td className="p-2.5 text-right space-x-1">
                      <button
                        type="button"
                        onClick={() => duplicateMed(med)}
                        className="p-1 text-slate-400 hover:text-sky-600 rounded hover:bg-slate-100"
                        title="Duplicate entry"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveMedication(med.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-slate-100"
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
