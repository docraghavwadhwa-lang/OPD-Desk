import React, { useState } from 'react';
import { Activity, Plus, Check, Sparkles } from 'lucide-react';
import { ChiefComplaintItem } from '../types/clinical';
import { COMMON_COMPLAINTS } from '../data/clinicalPresets';

interface SymptomsSectionProps {
  selectedComplaints: ChiefComplaintItem[];
  onToggleComplaint: (complaintName: string) => void;
  onAddCustomComplaint: (name: string) => void;
  onRemoveComplaint: (complaintName: string) => void;
}

export const SymptomsSection: React.FC<SymptomsSectionProps> = ({
  selectedComplaints,
  onToggleComplaint,
  onAddCustomComplaint,
  onRemoveComplaint,
}) => {
  const [customInput, setCustomInput] = useState('');

  const isSelected = (name: string) => selectedComplaints.some((c) => c.name.toLowerCase() === name.toLowerCase());

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customInput.trim()) return;
    onAddCustomComplaint(customInput.trim());
    setCustomInput('');
  };

  // Derive dynamic smart suggestions from selected complaints
  const selectedPresets = COMMON_COMPLAINTS.filter((preset) =>
    selectedComplaints.some((c) => c.name.toLowerCase() === preset.name.toLowerCase())
  );

  const dynamicSuggestions = Array.from(
    new Set(selectedPresets.flatMap((p) => p.associatedSymptoms))
  ).filter((sugg) => !isSelected(sugg));

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
            2
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Chief Complaints & Dynamic Clinical Triggers
            </h2>
            <p className="text-[11px] text-slate-500">
              Select primary complaints to auto-trigger smart associated symptoms, micro-HOPI, and pertinent history
            </p>
          </div>
        </div>

        {selectedComplaints.length > 0 && (
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
            {selectedComplaints.length} selected
          </span>
        )}
      </div>

      {/* Primary Preset Complaint Chips */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-sky-600" />
          Common Primary Complaints (Click to toggle):
        </label>
        <div className="flex flex-wrap gap-2">
          {COMMON_COMPLAINTS.map((preset) => {
            const active = isSelected(preset.name);
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => onToggleComplaint(preset.name)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                  active
                    ? 'bg-sky-600 text-white shadow-sm shadow-sky-600/25 ring-2 ring-sky-600 ring-offset-1'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                }`}
              >
                {active && <Check className="w-3.5 h-3.5" />}
                {preset.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dynamic Associated Symptoms (Smart Suggestion AI trigger) */}
      {dynamicSuggestions.length > 0 && (
        <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl space-y-1.5 animate-fade-in">
          <div className="flex items-center gap-1 text-xs font-semibold text-amber-900">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Smart Suggestions based on selected complaints (Click to add):</span>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {dynamicSuggestions.map((symptom) => (
              <button
                key={symptom}
                type="button"
                onClick={() => onAddCustomComplaint(symptom)}
                className="px-2.5 py-1 rounded-md text-xs bg-white text-amber-950 border border-amber-200 hover:bg-amber-100 hover:border-amber-300 transition-colors flex items-center gap-1 shadow-2xs font-medium"
              >
                <Plus className="w-3 h-3 text-amber-600" />
                {symptom}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Others, Please Specify (Mandatory requirement everywhere) */}
      <form onSubmit={handleAddCustom} className="pt-2 flex items-center gap-2">
        <input
          type="text"
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          placeholder="Others, please specify custom chief complaint..."
          className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
        />
        <button
          type="submit"
          className="px-3 py-2 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg flex items-center gap-1 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Other</span>
        </button>
      </form>

      {/* Selected Complaints Overview */}
      {selectedComplaints.length > 0 && (
        <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-slate-100">
          <span className="text-xs font-medium text-slate-500">Active Complaints:</span>
          {selectedComplaints.map((c) => (
            <span
              key={c.name}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs bg-sky-50 text-sky-800 border border-sky-200 font-semibold"
            >
              {c.name}
              <button
                type="button"
                onClick={() => onRemoveComplaint(c.name)}
                className="text-sky-600 hover:text-rose-600 ml-1 font-bold"
                title="Remove complaint"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
